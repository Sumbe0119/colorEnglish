const { allowedOrigins } = require("./src/origins.ts");
test("production restricts credentialed origins", () => {
  expect(allowedOrigins("production")).toEqual([
    "https://colorenglish.mn",
    "https://www.colorenglish.mn",
  ]);
  expect(allowedOrigins("development")).toContain("http://localhost:3001");
});
test("explicit additional origins only", () => {
  expect(allowedOrigins("production", "https://example.org")).toContain(
    "https://example.org",
  );
  expect(() => allowedOrigins("production", "*")).toThrow();
  expect(() =>
    allowedOrigins("production", "https://example.org/path"),
  ).toThrow();
});
