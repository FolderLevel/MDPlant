import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as fse from 'fs-extra';
import { after, before, it } from 'mocha';
import { copyDocument } from '../../lib/mdplantlib/copy';
import * as project from '../../lib/mdplantlib/project';
import * as mdplantlibapi from '../../mdplantlibapi';
// import * as myExtension from '../extension';

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	before(() => {
		console.log("before")
	})

	after(() => {
		console.log('after');
	});

	test('Sample test', () => {
		assert.equal(-1, [1, 2, 3].indexOf(5));
		assert.equal(-1, [1, 2, 3].indexOf(0));

		console.log(vscode.workspace.workspaceFolders)
	});

	test('Mermaid code fences are not treated as tree input', () => {
		const result = mdplantlibapi.parseTextBlock([
			'```mermaid',
			'* graph TD',
			'```',
		], '.', 1);

		assert.notEqual(result.type, mdplantlibapi.projectTextBlockTypeEnum.indent);
		assert.strictEqual(Object.prototype.hasOwnProperty.call(mdplantlibapi.projectTextBlockTypeEnum, 'plantuml'), false);
	});

	test('Unlabelled tree code fences remain supported', () => {
		const result = mdplantlibapi.parseTextBlock([
			'```',
			'* root',
			'  * child',
			'```',
		], '.', 1);

		assert.equal(result.type, mdplantlibapi.projectTextBlockTypeEnum.indent);
	});

	test('Subproject templates create refers but not images', () => {
		const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdplant-template-'));
		const subprojectDir = path.join(tempDir, 'subproject');

		try {
			project.newSubProject(subprojectDir);

			assert.ok(fs.existsSync(path.join(subprojectDir, 'docs', 'refers')));
			assert.strictEqual(fs.existsSync(path.join(subprojectDir, 'docs', 'images')), false);
		} finally {
			fse.removeSync(tempDir);
		}
	});

	test('Main project template stores sample images in refers', () => {
		const templateDocsDir = path.join(__dirname, '..', '..', 'lib', 'mdplantlib', 'res', 'mainProjectTemplate', 'src', '0000_Template', 'docs');

		assert.ok(fs.existsSync(path.join(templateDocsDir, 'refers', '0001_red_image.png')));
		assert.strictEqual(fs.existsSync(path.join(templateDocsDir, 'images')), false);
	});

	test('Document copies images and refers files when images directory exists', () => {
		const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdplant-copy-'));
		const sourceDir = path.join(tempDir, 'source');
		const targetDir = path.join(tempDir, 'target');
		const sourceDocument = path.join(sourceDir, '0001_example.md');
		const targetDocument = path.join(targetDir, '0000_target.md');

		try {
			fs.mkdirSync(path.join(sourceDir, 'images'), { recursive: true });
			fs.mkdirSync(path.join(sourceDir, 'refers'), { recursive: true });
			fs.mkdirSync(targetDir);
			fs.writeFileSync(sourceDocument, '# Example\n');
			fs.writeFileSync(path.join(sourceDir, 'images', '0001_image.png'), 'image');
			fs.writeFileSync(path.join(sourceDir, 'refers', '0001_reference.txt'), 'reference');

			const result = copyDocument(sourceDocument, [], targetDocument, false);
			const copiedDocumentDir = path.dirname(result.content);

			assert.ok(fs.existsSync(path.join(copiedDocumentDir, 'refers', '0001_reference.txt')));
			assert.ok(fs.existsSync(path.join(copiedDocumentDir, 'images', '0001_image.png')));
		} finally {
			fse.removeSync(tempDir);
		}
	});

	test('Document copy skips images when source has no images directory', () => {
		const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdplant-copy-'));
		const sourceDir = path.join(tempDir, 'source');
		const targetDir = path.join(tempDir, 'target');
		const sourceDocument = path.join(sourceDir, '0001_example.md');
		const targetDocument = path.join(targetDir, '0000_target.md');

		try {
			fs.mkdirSync(path.join(sourceDir, 'refers'), { recursive: true });
			fs.mkdirSync(targetDir);
			fs.writeFileSync(sourceDocument, '# Example\n');
			fs.writeFileSync(path.join(sourceDir, 'refers', '0001_reference.txt'), 'reference');

			const result = copyDocument(sourceDocument, [], targetDocument, false);
			const copiedDocumentDir = path.dirname(result.content);

			assert.ok(fs.existsSync(path.join(copiedDocumentDir, 'refers', '0001_reference.txt')));
			assert.strictEqual(fs.existsSync(path.join(copiedDocumentDir, 'images')), false);
		} finally {
			fse.removeSync(tempDir);
		}
	});
});
