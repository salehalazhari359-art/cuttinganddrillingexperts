import nextConfig from "eslint-config-next"

export default nextConfig
	.map((config) =>
		config.name === "next/typescript"
			? { ...config, files: [...config.files, "**/*.mts"] }
			: config,
	)
	.concat({
		rules: {
			"react-hooks/set-state-in-effect": "off",
			"react-hooks/purity": "off",
		},
	})