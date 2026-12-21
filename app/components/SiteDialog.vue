<script setup lang="ts">
  import { X } from "@lucide/vue";
  defineProps<{ title: string }>();
  const dialog = useTemplateRef<HTMLDialogElement>("dialog");
  const titleId = useId();

  function open() {
    dialog.value?.showModal();
  }
  function close() {
    dialog.value?.close();
  }
  defineExpose({ open, close });
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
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
