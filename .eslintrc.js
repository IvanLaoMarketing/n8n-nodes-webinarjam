module.exports = {
	root: true,
	overrides: [
		{
			files: ['nodes/**/*.ts'],
			env: { browser: true, es2021: true, node: true },
			parser: '@typescript-eslint/parser',
			parserOptions: {
				ecmaVersion: 'latest',
				sourceType: 'module',
				project: ['./tsconfig.json'],
				tsconfigRootDir: __dirname,
			},
			plugins: ['@typescript-eslint'],
			extends: ['plugin:n8n-nodes-base/nodes'],
		},
		{
			files: ['credentials/**/*.ts'],
			env: { browser: true, es2021: true, node: true },
			parser: '@typescript-eslint/parser',
			parserOptions: {
				ecmaVersion: 'latest',
				sourceType: 'module',
				project: ['./tsconfig.json'],
				tsconfigRootDir: __dirname,
			},
			plugins: ['@typescript-eslint'],
			extends: ['plugin:n8n-nodes-base/credentials'],
			rules: {
				'n8n-nodes-base/cred-class-field-documentation-url-miscased': 'off',
			},
		},
		{
			files: ['package.json'],
			extends: ['plugin:n8n-nodes-base/community'],
		},
	],
};
