/* Formulas typed into the tools: what is understood, and how one is shown in its field. */
const test = require("node:test"), assert = require("node:assert/strict");
const {openApp} = require("./app.js");
const app = openApp({today:"2027-01-05"});
const at = (src, x) => app.run(a => mathExpr(exprTyped(a.src)).f({x:a.x}), {src, x});
const show = src => app.run(s => exprPretty(s), src);

test("a root needs no bracket, a name in front is ignored", () => {
  assert.equal(at("√9", 0), 3);
  assert.equal(at("2√x + 1", 16), 9);
  assert.equal(at("√(x+1)", 8), 3);
  assert.equal(at("y = 2x + 1", 3), 7);
  assert.equal(at("f(x) = x² − 4", 3), 5);
});

test("a field shows a formula the way it is written by hand", () => {
  assert.equal(show("k*x+q"), "kx + q");
  assert.equal(show("a*(x-m)^2+n"), "a(x − m)² + n");
  assert.equal(show("a*sin(b*x)"), "a·sin(bx)");
  assert.equal(show("sqrt(x)"), "√(x)");
  assert.equal(show("2^x"), "2^x");
});

test("a formula that would read differently keeps its signs", () => {
  assert.equal(show("1/2*x"), "1/2·x");   /* not 1/2x */
  assert.equal(show("x^-2"), "x^-2");
  assert.equal(show("2*3"), "2·3");
});
