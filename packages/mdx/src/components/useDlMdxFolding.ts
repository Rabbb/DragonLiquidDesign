import { reactive, ref, type InjectionKey } from 'vue';

export function useDlMdxFolding(initiallyCollapsed: boolean) {
  const allCollapsed = ref(initiallyCollapsed);
  const exceptions = reactive(new Set<string>());

  function isCollapsed(id: string): boolean {
    if (exceptions.has(id)) return !allCollapsed.value;
    return allCollapsed.value;
  }

  function toggle(id: string) {
    if (!exceptions.delete(id)) exceptions.add(id);
  }

  function setAll(collapsed: boolean) {
    allCollapsed.value = collapsed;
    exceptions.clear();
  }

  return { allCollapsed, isCollapsed, toggle, setAll };
}

export const dlMdxCodeFoldingKey: InjectionKey<ReturnType<typeof useDlMdxFolding>> = Symbol('DlMdx code folding');
