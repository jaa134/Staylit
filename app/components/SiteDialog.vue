<script setup lang="ts">
  import { X } from "@lucide/vue";

  defineProps<{ title: string }>();

  const dialog = useTemplateRef<HTMLDialogElement>("dialog");
  const titleId = useId();
  const activeDialog = useActiveDialog();

  function open() {
    if (!dialog.value) return;

    dialog.value.showModal();
    activeDialog.value = titleId;
  }

  function close() {
    dialog.value?.close();
    clearActive();
  }

  function clearActive() {
    if (activeDialog.value === titleId) activeDialog.value = null;
  }

  onBeforeUnmount(clearActive);

  defineExpose({ open, close });
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    @cancel="clearActive"
  >
    <button
      class="round close"
      aria-label="Close"
      @click="close"
    >
      <X />
    </button>

    <h2 :id="titleId">{{ title }}</h2>
    <slot />
  </dialog>
</template>
