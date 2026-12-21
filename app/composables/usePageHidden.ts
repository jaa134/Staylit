export function usePageHidden() {
  const hidden = ref(false);

  function update() {
    hidden.value = document.hidden;
  }

  onMounted(() => {
    update();
    document.addEventListener("visibilitychange", update);
  });

  onBeforeUnmount(() => document.removeEventListener("visibilitychange", update));

  return readonly(hidden);
}
