// Viteビルド後処理：Viteが処理しなかった画像をdistへコピーし、出力されたJSの一覧を表示する。
import fs from 'fs';
import path from 'path';
// import時にDreamweaverタグ除去が実行される
import './strip-dreamweaver.js';

const distDir = path.resolve(process.env.BUILD_DIST_DIR || 'dist');
const sourceDir = path.resolve(process.env.BUILD_SOURCE_DIR || 'source');

// HTML（またはJS）内の href を、そのファイルの場所を起点にした絶対パスへ変換する
function resolveFromHtml(filePath, href) {
	return path.resolve(path.dirname(filePath), href);
}

// OS固有の区切り文字（Windowsの "\"）を "/" に統一する。HTMLに書くパスやログ表示用
function toPosixPath(filePath) {
	return filePath.split(path.sep).join('/');
}

// dir 配下から、指定した拡張子（例: '.js'）のファイルを再帰的に集めてフルパスの配列で返す
function listFiles(dir, ext, results = []) {
	for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, item.name);
		if (item.isDirectory()) {
			listFiles(fullPath, ext, results);
		} else if (item.name.endsWith(ext)) {
			results.push(fullPath);
		}
	}
	return results;
}

// distに出力されたViteのチャンクJSを、参照元（HTML・他のJS）付きで一覧表示する。身に覚えのないJSに気づくための確認用
// source/public からコピーされた自前のJSは対象外
function reportJsOutput() {
	const relDist = (file) => toPosixPath(path.relative(distDir, file));
	// source/public に同名ファイルがあれば、Viteが生成したものではなく public からコピーされたJS
	const isPublic = (file) => fs.existsSync(path.join(sourceDir, 'public', relDist(file)));
	const jsFiles = listFiles(distDir, '.js').filter((file) => !isPublic(file)).sort((a, b) => a.localeCompare(b));
	// JSファイルごとに「どのHTML(pages)・どのJS(scripts)から参照されているか」を記録するMap
	const usedBy = new Map(jsFiles.map((file) => [file, { pages: new Set(), scripts: new Set() }]));

	// sourceFile 内の "xxx.js" 文字列を探し、dist内のJSを指していれば参照元として登録する
	const collectRefs = (sourceFile, kind) => {
		const code = fs.readFileSync(sourceFile, 'utf8');
		for (const match of code.matchAll(/["']([^"'\s]+\.js)["']/g)) {
			const target = resolveFromHtml(sourceFile, match[1]);
			if (target !== sourceFile && usedBy.has(target)) {
				usedBy.get(target)[kind].add(sourceFile);
			}
		}
	};
	listFiles(distDir, '.html').forEach((file) => collectRefs(file, 'pages'));
	jsFiles.forEach((file) => collectRefs(file, 'scripts'));

	console.log('\nJS output:');
	for (const file of jsFiles) {
		const size = (fs.statSync(file).size / 1024).toFixed(1);
		const { pages, scripts } = usedBy.get(file);
		// 参照元の表示文字列を組み立てる（ページは最大3件まで、残りは「ほかNページ」に省略）
		const refs = [];
		if (pages.size > 0) {
			const names = Array.from(pages, relDist).sort();
			const rest = names.length > 3 ? ` ほか${names.length - 3}ページ` : '';
			refs.push(`${names.slice(0, 3).join(', ')}${rest}`);
		}
		if (scripts.size > 0) {
			refs.push(`JS: ${Array.from(scripts, (script) => path.basename(script)).sort().join(', ')}`);
		}
		console.log(`  ${relDist(file)} (${size} kB) ← ${refs.length > 0 ? refs.join(' / ') : '参照なし'}`);
	}
}

// ここから実行部分。dist がある場合のみ後処理を行う
if (fs.existsSync(distDir)) {
	// フェーズ1: Vite が処理しなかった画像（<a href> 参照など）を dist に同期コピー
	// src 配下を dest にコピーする。ドット始まりのファイルは除外、dest に既にあるファイルは上書きしない
	function syncDir(src, dest) {
		if (!fs.existsSync(src)) return;
		fs.mkdirSync(dest, { recursive: true });
		for (const item of fs.readdirSync(src, { withFileTypes: true })) {
			if (item.name.startsWith('.')) continue;
			const srcPath = path.join(src, item.name);
			const destPath = path.join(dest, item.name);
			if (item.isDirectory()) {
				syncDir(srcPath, destPath);
			} else if (!fs.existsSync(destPath)) {
				fs.copyFileSync(srcPath, destPath);
				console.log(`Copied: ${destPath}`);
			}
		}
	}

	const sourceImagesDir = path.join(sourceDir, 'assets', 'images');
	const distImagesDir = path.join(distDir, 'assets', 'images');
	syncDir(sourceImagesDir, distImagesDir);

	// フェーズ2: 出力されたJSの一覧を表示
	reportJsOutput();
}
