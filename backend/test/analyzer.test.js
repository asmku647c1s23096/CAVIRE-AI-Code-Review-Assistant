const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeCode } = require('../src/analyzer');

test('JavaScript checks common code quality issues', () => {
  const result = analyzeCode('function f(){\n var x=1;\n console.log(x);\n return x == 2;\n}', 'javascript');
  const issues = result.findings.map(x => x.issue);
  assert.ok(issues.includes('Use of var'));
  assert.ok(issues.includes('Console logging'));
  assert.ok(issues.includes('Loose equality'));
  assert.equal(result.metrics.functionCount, 1);
});

test('Python checks bare except and print', () => {
  const result = analyzeCode('def f():\n print("hello")\n try:\n  pass\n except:\n  pass', 'python');
  assert.ok(result.findings.some(x => x.issue === 'Bare except clause'));
  assert.ok(result.findings.some(x => x.issue === 'Print statement'));
});

test('Java checks console output and String equality', () => {
  const result = analyzeCode('class A { void f(String s) { if (s == "x") System.out.println(s); } }', 'java');
  assert.ok(result.findings.some(x => x.issue === 'Possible String comparison error'));
  assert.ok(result.findings.some(x => x.issue === 'System.out logging'));
});

test('C and C++ detect unsafe input and buffer APIs', () => {
  const c = analyzeCode('int main(){ char name[10]; gets(name); return 0; }', 'c');
  const cpp = analyzeCode('int main(){ char name[10]; gets(name); cout << "hi"; }', 'cpp');
  assert.ok(c.findings.some(x => x.issue === 'Unsafe gets() usage'));
  assert.ok(cpp.findings.some(x => x.issue === 'Unsafe gets() usage'));
  assert.ok(cpp.findings.some(x => x.issue === 'C++ console output'));
});

test('Empty input returns a finding and a bounded score', () => {
  const result = analyzeCode('', 'javascript');
  assert.ok(result.findings.some(x => x.issue === 'Empty source code'));
  assert.ok(result.score >= 0 && result.score <= 100);
});
