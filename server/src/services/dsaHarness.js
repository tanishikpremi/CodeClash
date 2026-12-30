// Generates LeetCode-style function stubs and Judge0 execution wrappers
// for JavaScript, Python 3, C++, and Java across supported value types.

const CPP_TYPES = {
  int: 'int',
  bool: 'bool',
  string: 'string',
  'int[]': 'vector<int>',
  'string[]': 'vector<string>',
  'int[][]': 'vector<vector<int>>',
};

const CPP_PARAM_TYPES = {
  int: 'int',
  bool: 'bool',
  string: 'string',
  'int[]': 'vector<int>&',
  'string[]': 'vector<string>&',
  'int[][]': 'vector<vector<int>>&',
};

const JAVA_TYPES = {
  int: 'int',
  bool: 'boolean',
  string: 'String',
  'int[]': 'int[]',
  'string[]': 'String[]',
  'int[][]': 'int[][]',
};

export function generateStarterCode(signature, language) {
  const { name, params, returnType } = signature;

  switch (language) {
    case 'javascript': {
      const argList = params.map((p) => p.name).join(', ');
      return `function ${name}(${argList}) {\n  // Write your logic here\n\n}`;
    }
    case 'python': {
      const argList = params.map((p) => p.name).join(', ');
      return `def ${name}(${argList}):\n    # Write your logic here\n    pass`;
    }
    case 'cpp': {
      const argList = params.map((p) => `${CPP_PARAM_TYPES[p.type]} ${p.name}`).join(', ');
      return `class Solution {\npublic:\n    ${CPP_TYPES[returnType]} ${name}(${argList}) {\n        // Write your logic here\n\n    }\n};`;
    }
    case 'java': {
      const argList = params.map((p) => `${JAVA_TYPES[p.type]} ${p.name}`).join(', ');
      return `class Solution {\n    public ${JAVA_TYPES[returnType]} ${name}(${argList}) {\n        // Write your logic here\n\n    }\n}`;
    }
    default:
      return '';
  }
}

export function generateAllStarterCodes(signature) {
  return {
    javascript: generateStarterCode(signature, 'javascript'),
    python: generateStarterCode(signature, 'python'),
    cpp: generateStarterCode(signature, 'cpp'),
    java: generateStarterCode(signature, 'java'),
  };
}

function escapeStr(s) {
  return JSON.stringify(String(s));
}

function toCppLiteral(val, type) {
  switch (type) {
    case 'int':
      return String(Math.trunc(Number(val)));
    case 'bool':
      return val ? 'true' : 'false';
    case 'string':
      return `string(${escapeStr(val)})`;
    case 'int[]':
      return `{${val.map((x) => Math.trunc(Number(x))).join(', ')}}`;
    case 'string[]':
      return `{${val.map((s) => `string(${escapeStr(s)})`).join(', ')}}`;
    case 'int[][]':
      return `{${val.map((row) => `{${row.map((x) => Math.trunc(Number(x))).join(', ')}}`).join(', ')}}`;
    default:
      return '0';
  }
}

function toJavaLiteral(val, type) {
  switch (type) {
    case 'int':
      return String(Math.trunc(Number(val)));
    case 'bool':
      return val ? 'true' : 'false';
    case 'string':
      return escapeStr(val);
    case 'int[]':
      return `new int[]{${val.map((x) => Math.trunc(Number(x))).join(', ')}}`;
    case 'string[]':
      return `new String[]{${val.map((s) => escapeStr(s)).join(', ')}}`;
    case 'int[][]':
      return `new int[][]{${val.map((row) => `{${row.map((x) => Math.trunc(Number(x))).join(', ')}}`).join(', ')}}`;
    default:
      return '0';
  }
}

function cppPrinter(returnType) {
  switch (returnType) {
    case 'int':
      return 'cout << __res;';
    case 'bool':
      return 'cout << (__res ? "true" : "false");';
    case 'string':
      return 'cout << "\\"" << __res << "\\"";';
    case 'int[]':
      return 'cout << "["; for (size_t i = 0; i < __res.size(); i++) { if (i) cout << ","; cout << __res[i]; } cout << "]";';
    case 'string[]':
      return 'cout << "["; for (size_t i = 0; i < __res.size(); i++) { if (i) cout << ","; cout << "\\"" << __res[i] << "\\""; } cout << "]";';
    case 'int[][]':
      return 'cout << "["; for (size_t i = 0; i < __res.size(); i++) { if (i) cout << ","; cout << "["; for (size_t j = 0; j < __res[i].size(); j++) { if (j) cout << ","; cout << __res[i][j]; } cout << "]"; } cout << "]";';
    default:
      return 'cout << __res;';
  }
}

function javaPrinter(returnType) {
  switch (returnType) {
    case 'int':
      return 'System.out.print(__res);';
    case 'bool':
      return 'System.out.print(__res ? "true" : "false");';
    case 'string':
      return 'System.out.print("\\"" + __res + "\\"");';
    case 'int[]':
      return 'StringBuilder sb = new StringBuilder("["); for (int i = 0; i < __res.length; i++) { if (i > 0) sb.append(","); sb.append(__res[i]); } sb.append("]"); System.out.print(sb.toString());';
    case 'string[]':
      return 'StringBuilder sb = new StringBuilder("["); for (int i = 0; i < __res.length; i++) { if (i > 0) sb.append(","); sb.append("\\"").append(__res[i]).append("\\""); } sb.append("]"); System.out.print(sb.toString());';
    case 'int[][]':
      return 'StringBuilder sb = new StringBuilder("["); for (int i = 0; i < __res.length; i++) { if (i > 0) sb.append(","); sb.append("["); for (int j = 0; j < __res[i].length; j++) { if (j > 0) sb.append(","); sb.append(__res[i][j]); } sb.append("]"); } sb.append("]"); System.out.print(sb.toString());';
    default:
      return 'System.out.print(__res);';
  }
}

export function wrapForJudge0(sourceCode, signature, args, language) {
  const { name, params, returnType } = signature;

  switch (language) {
    case 'javascript': {
      const jsonArgs = args.map((a) => JSON.stringify(a)).join(', ');
      return `${sourceCode}\n\nconst __result = ${name}(${jsonArgs});\nprocess.stdout.write(JSON.stringify(__result));\n`;
    }
    case 'python': {
      const pyArgs = args.map((a) => `json.loads(${JSON.stringify(JSON.stringify(a))})`).join(', ');
      return `import json\nfrom typing import *\n\n${sourceCode}\n\n__result = ${name}(${pyArgs})\nprint(json.dumps(__result, separators=(',', ':')), end='')\n`;
    }
    case 'cpp': {
      const decls = params
        .map((p, i) => `    ${CPP_TYPES[p.type]} __arg${i} = ${toCppLiteral(args[i], p.type)};`)
        .join('\n');
      const callArgs = params.map((_, i) => `__arg${i}`).join(', ');
      return `#include <bits/stdc++.h>\nusing namespace std;\n\n${sourceCode}\n\nint main() {\n    Solution __sol;\n${decls}\n    auto __res = __sol.${name}(${callArgs});\n    ${cppPrinter(returnType)}\n    return 0;\n}\n`;
    }
    case 'java': {
      const decls = params
        .map((p, i) => `        ${JAVA_TYPES[p.type]} __arg${i} = ${toJavaLiteral(args[i], p.type)};`)
        .join('\n');
      const callArgs = params.map((_, i) => `__arg${i}`).join(', ');
      return `import java.util.*;\n\n${sourceCode}\n\npublic class Main {\n    public static void main(String[] args) {\n        Solution __sol = new Solution();\n${decls}\n        ${JAVA_TYPES[returnType]} __res = __sol.${name}(${callArgs});\n        ${javaPrinter(returnType)}\n    }\n}\n`;
    }
    default:
      return sourceCode;
  }
}

export function wrapAllTestsForRunner(sourceCode, signature, testCases, language) {
  const { name, params, returnType } = signature;

  switch (language) {
    case 'javascript': {
      const calls = testCases
        .map((tc) => `console.log(JSON.stringify(${name}(${tc.args.map((a) => JSON.stringify(a)).join(', ')})));`)
        .join('\n');
      return `${sourceCode}\n\n${calls}\n`;
    }
    case 'python': {
      const calls = testCases
        .map((tc) => {
          const pyArgs = tc.args.map((a) => `json.loads(${JSON.stringify(JSON.stringify(a))})`).join(', ');
          return `print(json.dumps(${name}(${pyArgs}), separators=(',', ':')))`;
        })
        .join('\n');
      return `import json\nfrom typing import *\n\n${sourceCode}\n\n${calls}\n`;
    }
    case 'cpp': {
      const blocks = testCases
        .map((tc, idx) => {
          const decls = params
            .map((p, i) => `        ${CPP_TYPES[p.type]} __a${idx}_${i} = ${toCppLiteral(tc.args[i], p.type)};`)
            .join('\n');
          const callArgs = params.map((_, i) => `__a${idx}_${i}`).join(', ');
          return `    {\n${decls}\n        auto __res = __sol.${name}(${callArgs});\n        ${cppPrinter(returnType)}\n        cout << "\\n";\n    }`;
        })
        .join('\n');
      return `#include <bits/stdc++.h>\nusing namespace std;\n\n${sourceCode}\n\nint main() {\n    Solution __sol;\n${blocks}\n    return 0;\n}\n`;
    }
    case 'java': {
      const blocks = testCases
        .map((tc, idx) => {
          const decls = params
            .map((p, i) => `            ${JAVA_TYPES[p.type]} __a${idx}_${i} = ${toJavaLiteral(tc.args[i], p.type)};`)
            .join('\n');
          const callArgs = params.map((_, i) => `__a${idx}_${i}`).join(', ');
          return `        {\n${decls}\n            ${JAVA_TYPES[returnType]} __res = __sol.${name}(${callArgs});\n            ${javaPrinter(returnType)}\n            System.out.println();\n        }`;
        })
        .join('\n');
      return `import java.util.*;\n\n${sourceCode}\n\npublic class Main {\n    public static void main(String[] args) {\n        Solution __sol = new Solution();\n${blocks}\n    }\n}\n`;
    }
    default:
      return sourceCode;
  }
}

export function canonicalJson(value) {
  return JSON.stringify(value);
}
