import { existsSync } from "node:fs"
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import ts from "typescript"

const dataDirectory = resolve("data")
const blogFile = resolve(dataDirectory, "blog.ts")
const chunkDirectory = resolve(dataDirectory, "blog-chunks")
const chunkSize = 8
const metadataFields = ["title", "slug", "date", "image", "description"]
const schemaStringFields = ["url", "articleSection", "headline", "description"]

function getPropertyName(property, sourceFile) {
  if (!ts.isPropertyAssignment(property)) return ""
  return property.name.getText(sourceFile).replace(/^['"]|['"]$/g, "")
}

function getObjectProperties(object, sourceFile) {
  if (!ts.isObjectLiteralExpression(object)) {
    throw new TypeError("Expected an object in blog data.")
  }
  return new Map(object.properties
    .map((property) => [getPropertyName(property, sourceFile), property])
    .filter(([name]) => name))
}

function getArrayInitializer(initializer) {
  if (ts.isArrayLiteralExpression(initializer)) return initializer
  if (ts.isSatisfiesExpression(initializer) && ts.isArrayLiteralExpression(initializer.expression)) {
    return initializer.expression
  }
  throw new TypeError("Expected a blog data array.")
}

function readBlogArray(source, fileName, variableName) {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true)
  if (sourceFile.parseDiagnostics.length) {
    throw new SyntaxError(`Unable to parse ${fileName}.`)
  }

  const declaration = sourceFile.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
    .find((item) => item.name.getText(sourceFile) === variableName)
  if (!declaration?.initializer) {
    throw new TypeError(`Unable to find ${variableName} in ${fileName}.`)
  }

  return {
    sourceFile,
    entries: getArrayInitializer(declaration.initializer).elements,
  }
}

function getStringValue(node, sourceFile, field, slug) {
  if (!node || !ts.isStringLiteralLike(node)) {
    throw new TypeError(`Blog post ${slug} has an unsupported ${field} value.`)
  }
  return node.text
}

function getPostMetadata(entry, sourceFile) {
  const properties = getObjectProperties(entry, sourceFile)
  const metadata = {}
  for (const field of metadataFields) {
    const property = properties.get(field)
    metadata[field] = getStringValue(property?.initializer, sourceFile, field, "without a slug")
  }
  return { metadata, properties }
}

function getSchemaSummary(schemaNode, sourceFile, slug) {
  const schemaProperties = getObjectProperties(schemaNode, sourceFile)
  const summary = {}

  for (const field of schemaStringFields) {
    const property = schemaProperties.get(field)
    if (!property) continue
    if (!ts.isStringLiteralLike(property.initializer)) {
      throw new TypeError(`Blog post ${slug} has an unsupported schema ${field} value.`)
    }
    summary[field] = property.initializer.text
  }

  const keywords = schemaProperties.get("keywords")?.initializer
  if (keywords) {
    if (!ts.isArrayLiteralExpression(keywords)) {
      throw new TypeError(`Blog post ${slug} has unsupported schema keywords.`)
    }
    summary.keywords = keywords.elements.flatMap((keyword) => {
      if (!ts.isStringLiteralLike(keyword)) {
        throw new TypeError(`Blog post ${slug} has a non-literal schema keyword.`)
      }
      return [keyword.text]
    })
  }

  const mainEntity = schemaProperties.get("mainEntityOfPage")?.initializer
  if (mainEntity) {
    const mainEntityProperties = getObjectProperties(mainEntity, sourceFile)
    const id = mainEntityProperties.get("@id")
    if (id) {
      if (!ts.isStringLiteralLike(id.initializer)) {
        throw new TypeError(`Blog post ${slug} has an unsupported mainEntityOfPage @id.`)
      }
      summary.mainEntityOfPage = { "@id": id.initializer.text }
    }
  }

  return summary
}

function getChunkPosts(source, fileName, variableName) {
  const { sourceFile, entries } = readBlogArray(source, fileName, variableName)
  return entries.map((entry) => {
    const { metadata, properties } = getPostMetadata(entry, sourceFile)
    const content = properties.get("contentAr")?.initializer
    if (!content || !ts.isTemplateExpression(content) && !ts.isNoSubstitutionTemplateLiteral(content)) {
      throw new TypeError(`Blog post ${metadata.slug} has unsupported article content.`)
    }
    const schema = properties.get("schema")?.initializer
    if (!schema || !ts.isObjectLiteralExpression(schema)) {
      throw new TypeError(`Blog post ${metadata.slug} has unsupported schema data.`)
    }

    return {
      metadata,
      schema: getSchemaSummary(schema, sourceFile, metadata.slug),
      source: entry.getText(sourceFile),
    }
  })
}

function renderChunk(posts) {
  return [
    'import type { LegacyBlogPost } from "../blog-types"',
    "",
    "export const blogPosts = [",
    posts.map(({ source }) => source).join(",\n"),
    "] satisfies LegacyBlogPost[]",
    "",
  ].join("\n")
}

function renderBlogIndex(posts, chunkFiles) {
  const chunkIndexes = new Map(chunkFiles.map((fileName, index) => [fileName, index]))
  const index = posts.map(({ metadata, schema }) =>
    `  ${JSON.stringify(metadata)},`,
  ).join("\n")
  const chunks = chunkFiles.map((fileName) => `  () => import("./blog-chunks/${fileName.replace(/\.ts$/, "")}"),`)
  const chunkMap = posts.map(({ metadata, chunkFile }, index) => {
    const chunkNumber = chunkFile
      ? chunkIndexes.get(chunkFile)
      : Math.floor(index / chunkSize)
    if (chunkNumber === undefined) {
      throw new Error(`No chunk was found for blog post ${metadata.slug}.`)
    }
    return `  [${JSON.stringify(metadata.slug)}, ${chunkNumber}],`
  })

  return [
    'import type { BlogPostSummary, LegacyBlogPost } from "./blog-types"',
    "",
    "const blog: BlogPostSummary[] = [",
    index,
    "]",
    "",
    "export const blogNewestFirst = [...blog].sort((a, b) =>",
    "  new Date(b.date).getTime() - new Date(a.date).getTime(),",
    ")",
    "",
    "const blogChunkLoaders: Array<() => Promise<{ blogPosts: LegacyBlogPost[] }>> = [",
    ...chunks,
    "]",
    "",
    "const blogPostChunkBySlug = new Map<string, number>([",
    ...chunkMap,
    "])",
    "",
    "export async function getStaticBlogPost(slug: string): Promise<LegacyBlogPost | undefined> {",
    "  const chunkIndex = blogPostChunkBySlug.get(slug)",
    "  if (chunkIndex === undefined) return undefined",
    "",
    "  const { blogPosts } = await blogChunkLoaders[chunkIndex]()",
    "  return blogPosts.find((post) => post.slug === slug)",
    "}",
    "",
    "export async function getAllStaticBlogPosts(): Promise<LegacyBlogPost[]> {",
    "  const chunks = await Promise.all(blogChunkLoaders.map((loadChunk) => loadChunk()))",
    "  return chunks.flatMap(({ blogPosts }) => blogPosts)",
    "}",
    "",
  ].join("\n")
}

function renderLegacyBlogIndex(posts) {
  const index = posts.map(({ metadata, schema }) =>
    `  ${JSON.stringify({ ...metadata, schema })},`,
  ).join("\n")

  return [
    'import type { LegacyBlogSeoSummary } from "./blog-types"',
    "",
    "const legacyBlogPosts: LegacyBlogSeoSummary[] = [",
    index,
    "]",
    "",
    "export const legacyBlogPostsNewestFirst = [...legacyBlogPosts].sort((a, b) =>",
    "  new Date(b.date).getTime() - new Date(a.date).getTime(),",
    ")",
    "",
  ].join("\n")
}

async function listChunkFiles(directory) {
  return (await readdir(directory))
    .filter((fileName) => /^chunk-\d{3}\.ts$/.test(fileName))
    .sort()
}

async function readExistingChunks() {
  const chunkFiles = await listChunkFiles(chunkDirectory)
  if (!chunkFiles.length) throw new TypeError("The blog chunk directory is empty.")

  const posts = []
  for (const fileName of chunkFiles) {
    const chunkPath = resolve(chunkDirectory, fileName)
    const source = await readFile(chunkPath, "utf8")
    const { entries } = readBlogArray(source, chunkPath, "blogPosts")
    posts.push(...getChunkPosts(source, chunkPath, "blogPosts")
      .map((post) => ({ ...post, chunkFile: fileName })))
    if (entries.length > chunkSize) {
      throw new RangeError(`${fileName} contains more than ${chunkSize} articles.`)
    }
  }
  return { chunkFiles, posts }
}

async function splitOriginalModule() {
  const source = await readFile(blogFile, "utf8")
  const { entries } = readBlogArray(source, blogFile, "blog")
  if (!entries.length) throw new TypeError("The original blog array is empty.")

  const originalPosts = getChunkPosts(source, blogFile, "blog")
  const temporaryDirectory = resolve(dataDirectory, `.blog-chunks.tmp-${process.pid}`)
  if (existsSync(temporaryDirectory)) {
    throw new Error(`Temporary directory already exists: ${temporaryDirectory}`)
  }

  let committed = false
  try {
    await mkdir(temporaryDirectory)
    const chunkFiles = []
    for (let offset = 0; offset < entries.length; offset += chunkSize) {
      const fileName = `chunk-${String(chunkFiles.length).padStart(3, "0")}.ts`
      const posts = originalPosts.slice(offset, offset + chunkSize)
      await writeFile(resolve(temporaryDirectory, fileName), renderChunk(posts), "utf8")
      chunkFiles.push(fileName)
    }

    const splitPosts = []
    for (const fileName of chunkFiles) {
      const chunkPath = resolve(temporaryDirectory, fileName)
      const parsedChunk = getChunkPosts(
        await readFile(chunkPath, "utf8"),
        chunkPath,
        "blogPosts",
      )
      splitPosts.push(...parsedChunk.map((post) => ({ ...post, chunkFile: fileName })))
    }
    if (splitPosts.length !== originalPosts.length) {
      throw new Error("The split blog article count does not match the source.")
    }
    originalPosts.forEach((post, index) => {
      if (
        post.source !== splitPosts[index].source
        || post.metadata.slug !== splitPosts[index].metadata.slug
        || post.metadata.title !== splitPosts[index].metadata.title
        || post.metadata.date !== splitPosts[index].metadata.date
      ) {
        throw new Error(`The split changed article data at position ${index + 1}.`)
      }
    })

    await rename(temporaryDirectory, chunkDirectory)
    committed = true
    return { chunkFiles, posts: splitPosts }
  } finally {
    if (!committed) await rm(temporaryDirectory, { recursive: true, force: true })
  }
}

let blogData
if (existsSync(chunkDirectory)) {
  blogData = await readExistingChunks()
} else {
  blogData = await splitOriginalModule()
}

const indexPath = `${blogFile}.tmp`
const legacyIndexPath = resolve(dataDirectory, "blog-legacy-index.ts")
const legacyIndexTemporaryPath = `${legacyIndexPath}.tmp`
try {
  await writeFile(indexPath, renderBlogIndex(blogData.posts, blogData.chunkFiles), "utf8")
  await writeFile(legacyIndexTemporaryPath, renderLegacyBlogIndex(blogData.posts), "utf8")
  await rename(indexPath, blogFile)
  await rename(legacyIndexTemporaryPath, legacyIndexPath)
} catch (error) {
  await rm(indexPath, { force: true })
  await rm(legacyIndexTemporaryPath, { force: true })
  throw error
}

console.log(`Prepared ${blogData.posts.length} blog posts in ${blogData.chunkFiles.length} lazy-loaded chunks.`)
