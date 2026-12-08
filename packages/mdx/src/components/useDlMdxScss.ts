/// <reference types="vite/client" />
import { onMounted, ref, watch, type ComputedRef } from 'vue';

interface CompiledStyle {
  css: string;
  error: string;
}

export function useDlMdxScss(source: ComputedRef<string>, scope: string) {
  const css = ref('');
  const error = ref('');
  const pending = ref(Boolean(source.value.trim()));

  onMounted(() => {
    watch(source, (value, _previous, onCleanup) => {
      css.value = '';
      error.value = '';
      pending.value = Boolean(value.trim());
      if (!pending.value) return;

      let worker: Worker | undefined;
      let deadline: ReturnType<typeof setTimeout> | undefined;
      let canceled = false;
      const delay = setTimeout(compile, 160);

      onCleanup(() => {
        canceled = true;
        clearTimeout(delay);
        clearTimeout(deadline);
        worker?.terminate();
      });

      function settle(result: CompiledStyle) {
        if (canceled) return;
        clearTimeout(deadline);
        worker?.terminate();
        css.value = result.css;
        error.value = result.error;
        pending.value = false;
      }

      async function compile() {
        try {
          const { default: ScssWorker } = await import('./dl-mdx-scss.worker?worker&inline');
          if (canceled) return;

          worker = new ScssWorker();
          worker.onmessage = (event: MessageEvent<CompiledStyle>) => settle(event.data);
          worker.onerror = () => settle({ css: '', error: '无法启动文档 SCSS 编译器。' });
          deadline = setTimeout(() => settle({ css: '', error: '文档 SCSS 编译超时。' }), 5000);
          worker.postMessage({ source: value, scope });
        } catch (cause) {
          let message = '无法加载文档 SCSS 编译器。';
          if (cause instanceof Error) message = cause.message;
          settle({ css: '', error: message });
        }
      }
    }, { immediate: true });
  });

  return { css, error, pending };
}
