import { generate, ident, parse, walk, type CssNode } from 'css-tree';
import { compileString, Logger } from 'sass';

interface CompileRequest {
  source: string;
  scope: string;
}

const allowedAtRules = new Set(['container', 'media', 'supports']);
const externalFunctions = new Set(['url', 'src', 'image-set', '-webkit-image-set', 'image']);
const localPositions = new Set(['static', 'relative', 'absolute']);

self.addEventListener('message', (event: MessageEvent<CompileRequest>) => {
  try {
    const { source, scope } = event.data;
    if (source.length > 24_000) throw new Error('SCSS 不能超过 24,000 字符。');
    if (!/^[a-zA-Z0-9_-]+$/.test(scope)) throw new Error('文档样式作用域无效。');

    const { css } = compileString(source, { logger: Logger.silent });
    if (css.length > 96_000) throw new Error('编译后的文档样式超过长度限制。');

    const tree = parse(css, { parseCustomProperty: true });
    const prefix = `:where([data-dl-mdx-scope="${scope}"])`;
    walk(tree, {
      leave(node: CssNode) {
        if (node.type === 'Raw' || node.type === 'Url') {
          throw new Error('文档样式包含无法安全限定作用域的内容。');
        }
        if (node.type === 'Function') {
          const name = ident.decode(node.name).toLowerCase();
          if (externalFunctions.has(name)) throw new Error('文档样式不能加载外部资源。');
        }
        if (node.type === 'Atrule') {
          const name = ident.decode(node.name).toLowerCase();
          if (!allowedAtRules.has(name)) throw new Error(`文档样式不支持 @${name}。`);
        }
        if (node.type === 'Declaration' && ident.decode(node.property).toLowerCase() === 'position') {
          const position = generate(node.value).toLowerCase();
          if (!localPositions.has(position)) throw new Error('文档样式必须使用文档内定位。');
        }
        if (node.type !== 'Rule') return;
        if (node.prelude.type !== 'SelectorList') throw new Error('文档样式包含无效选择器。');

        const selectors: string[] = [];
        for (const selector of node.prelude.children) {
          if (selector.type !== 'Selector' || selector.children.first?.type === 'Combinator') {
            throw new Error('文档样式包含无效的相对选择器。');
          }
          const text = generate(selector);
          selectors.push(`${prefix} ${text}`);
        }

        const scoped = selectors.join(',');
        const prelude = parse(scoped, { context: 'selectorList' });
        if (prelude.type !== 'SelectorList') throw new Error('文档样式作用域无效。');
        node.prelude = prelude;
      },
    });

    const result = generate(tree);
    self.postMessage({ css: result, error: '' });
  } catch (cause) {
    let error = '无法编译文档 SCSS。';
    if (cause instanceof Error) error = cause.message;
    self.postMessage({ css: '', error });
  }
});
