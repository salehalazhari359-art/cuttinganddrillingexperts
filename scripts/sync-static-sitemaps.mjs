import { readFile, rename, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import ts from "typescript"

import {
  SITE_URL,
  createUrlset,
  escapeXml,
  extractUrlsetEntries,
  mergeUrlsetEntries,
} from "../lib/sitemap-xml.mjs"

const videoSitemapPath = resolve("public/video-sitemap.xml")

function getArrayElements(source, filename, variableName) {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true)
  let elements

  const visit = (node) => {
    if (
      ts.isVariableDeclaration(node)
      && node.name.getText(file) === variableName
      && node.initializer
      && ts.isArrayLiteralExpression(node.initializer)
    ) {
      elements = node.initializer.elements
      return
    }
    if (!elements) ts.forEachChild(node, visit)
  }
  visit(file)

  if (!elements) throw new Error(`Could not read ${variableName} from ${filename}.`)
  return { file, elements }
}

function propertyName(property, sourceFile) {
  return ts.isPropertyAssignment(property)
    ? property.name.getText(sourceFile).replace(/^["']|["']$/g, "")
    : ""
}

function stringProperty(object, name, sourceFile) {
  if (!ts.isObjectLiteralExpression(object)) return ""
  const property = object.properties.find((item) => propertyName(item, sourceFile) === name)
  return property && ts.isPropertyAssignment(property) && ts.isStringLiteralLike(property.initializer)
    ? property.initializer.text
    : ""
}

function getProjectVideos(source) {
  const { file, elements } = getArrayElements(source, "data/projects.ts", "projects")

  return elements.flatMap((project) => {
    if (!ts.isObjectLiteralExpression(project)) {
      throw new Error("A project is not an object; the video sitemap was not changed.")
    }
    const video = stringProperty(project, "video", file)
    if (!video) return []

    const values = {
      slug: stringProperty(project, "slug", file),
      title: stringProperty(project, "title", file),
      image: stringProperty(project, "image", file),
      description: stringProperty(project, "description", file),
      videoType: stringProperty(project, "videoType", file),
      publishedAt: stringProperty(project, "videoPublishedAt", file),
    }
    if (Object.entries(values).some(([key, value]) => key !== "videoType" && !value)) {
      throw new Error("A project video is missing sitemap metadata; the video sitemap was not changed.")
    }
    const date = new Date(values.publishedAt)
    if (!Number.isFinite(date.getTime())) {
      throw new Error(`Project video ${values.slug} has an invalid publication date; the video sitemap was not changed.`)
    }

    return [{
      pageUrl: new URL(`/projects/${values.slug}`, SITE_URL).toString(),
      videoUrl: new URL(video, SITE_URL).toString(),
      thumbnailUrl: new URL(values.image, SITE_URL).toString(),
      title: values.title,
      description: values.description,
      videoType: values.videoType === "youtube" ? "youtube" : "file",
      publishedAt: date.toISOString(),
    }]
  })
}

function renderVideoEntry(video) {
  const videoLocation = video.videoType === "youtube"
    ? `<video:player_loc allow_embed="yes">${escapeXml(video.videoUrl)}</video:player_loc>`
    : `<video:content_loc>${escapeXml(video.videoUrl)}</video:content_loc>`

  return {
    url: video.pageUrl,
    xml: `<url>\n  <loc>${escapeXml(video.pageUrl)}</loc>\n  <video:video>\n    <video:thumbnail_loc>${escapeXml(video.thumbnailUrl)}</video:thumbnail_loc>\n    <video:title>${escapeXml(video.title)}</video:title>\n    <video:description>${escapeXml(video.description)}</video:description>\n    ${videoLocation}\n    <video:publication_date>${escapeXml(video.publishedAt)}</video:publication_date>\n    <video:family_friendly>yes</video:family_friendly>\n  </video:video>\n</url>`,
  }
}

async function writeFilesAtomically(outputs) {
  const temporary = outputs.map(([path]) => `${path}.tmp`)
  try {
    await Promise.all(outputs.map(([path, content], index) => writeFile(temporary[index], content, "utf8")))
    for (let index = 0; index < outputs.length; index += 1) {
      await rename(temporary[index], outputs[index][0])
    }
  } catch (error) {
    const { unlink } = await import("node:fs/promises")
    await Promise.all(temporary.map((path) => unlink(path).catch(() => {})))
    throw error
  }
}

const [existingVideos, projectSource] = await Promise.all([
  readFile(videoSitemapPath, "utf8"),
  readFile(resolve("data/projects.ts"), "utf8"),
])
const videoAttributes = ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"'
const videoSitemap = mergeUrlsetEntries(
  existingVideos,
  createUrlset(getProjectVideos(projectSource).map(renderVideoEntry), videoAttributes),
  videoSitemapPath,
  { preserveExisting: true },
)

await writeFilesAtomically([[videoSitemapPath, videoSitemap]])

const videoCount = extractUrlsetEntries(videoSitemap, videoSitemapPath).entries.length
console.log(`Prepared video sitemap: ${videoCount} video pages. The dynamic main sitemap is not written by this script.`)
