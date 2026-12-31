import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, rmdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

test("reports duplicate codes for a qualified contracterror attribute", (t) => {
	const directory = mkdtempSync(join(tmpdir(), "soroban-errcode-"))
	const source = join(directory, "errors.rs")
	t.after(() => {
		rmSync(source, { force: true })
		rmdirSync(directory)
	})

	writeFileSync(source, [
		"#[soroban_sdk::contracterror]",
		"pub enum ExampleError {",
		"    First = 7,",
		"    Second = 7,",
		"}",
	].join("\n"))

	const cli = fileURLToPath(new URL("../bin/soroban-errcode-lint.js", import.meta.url))
	const result = spawnSync(process.execPath, [cli, "--json", source], { encoding: "utf8" })
	assert.ifError(result.error)
	assert.equal(result.status, 1, result.stderr)

	const output = JSON.parse(result.stdout)
	assert.deepEqual(output.enums.map((declaration) => declaration.name), ["ExampleError"])
	assert.deepEqual(output.findings.map((finding) => finding.rule), ["duplicate-discriminant"])
})
