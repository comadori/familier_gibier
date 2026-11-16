// Viteビルド後処理：dist内のHTMLからDreamweaverのテンプレートタグ（コメント）を除去する。
import fs from 'fs';
import path from 'path';

const distDir = path.resolve(process.env.BUILD_DIST_DIR || 'dist');

function stripDreamweaverComments(html) {
	return html
		.replace(/<!--\s*InstanceBegin[^]*?-->/g, '')
		.replace(/<!--\s*InstanceParam[^]*?-->/g, '')
		.replace(/<!--\s*InstanceEndEditable\s*-->/g, '')
		.replace(/<!--\s*InstanceEnd\s*-->/g, '');
}

function walk(dir) {
	fs.readdirSync(dir).forEach((file) => {
		const fullPath = path.join(dir, file);
		if (fs.statSync(fullPath).isDirectory()) {
			walk(fullPath);
			return;
		}

		if (!file.endsWith('.html')) return;

		const original = fs.readFileSync(fullPath, 'utf8');
		const stripped = stripDreamweaverComments(original);

		if (stripped !== original) {
			fs.writeFileSync(fullPath, stripped, 'utf8');
			console.log(`Stripped Dreamweaver tags: ${fullPath}`);
		}
	});
}

if (fs.existsSync(distDir)) {
	walk(distDir);
}
