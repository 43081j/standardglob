import assert from "node:assert/strict"
import fs from "node:fs/promises"
import path from "node:path"
import { describe, test } from "node:test"

import { parse } from "yaml"

type TestFile = {
	name: string
	tests: Array<{
		name: string
		pattern: string
		matches?: string[]
		rejects?: string[]
		error?: string
	}>
}

const testDir = path.resolve(import.meta.dirname, "../..")

export async function generateTests(
	name: string,
	matcherFn: (pattern: string, path: string) => boolean,
) {
	const testFilePaths = await Array.fromAsync(fs.glob("*.yml", { cwd: testDir }))

	const testFiles = await Promise.all(
		testFilePaths.map(async (testFilePath) => {
			const testFile = await fs.readFile(path.join(testDir, testFilePath), "utf8")
			return parse(testFile) as TestFile
		}),
	)

	describe(name, () => {
		for (const file of testFiles) {
			describe(file.name, () => {
				for (const testCase of file.tests) {
					describe(testCase.name, () => {
						const { pattern } = testCase

						for (const path of testCase.matches ?? []) {
							test(`true <- ${path} - ${pattern}`, () => {
								assert.deepEqual(matcherFn(pattern, path), true)
							})
						}

						for (const path of testCase.rejects ?? []) {
							test(`false <- ${path} - ${pattern}`, () => {
								assert.deepEqual(matcherFn(pattern, path), false)
							})
						}

						if (testCase.error) {
							const expectedError = testCase.error

							test(`throws ${expectedError} <- ${pattern}`, () => {
								assert.throws(
									() => matcherFn(pattern, ""),
									(error: unknown) => {
										assert.ok(
											error instanceof Error,
											`Expected an Error, got ${(error as Error | null)?.toString()}`,
										)
										assert.ok(
											error.message.includes(expectedError),
											`Expected error message to include ${JSON.stringify(expectedError)}, got ${JSON.stringify(error.message)}`,
										)

										return true
									},
								)
							})
						}
					})
				}
			})
		}
	})
}
