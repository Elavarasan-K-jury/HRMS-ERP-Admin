<template>
  <nav class="ap-module-nav" aria-label="Module navigation">
    <a
      v-for="item in items"
      :key="item.key"
      :href="item.href || '#'"
      class="ap-module-item"
      :class="{ active: item.key === active }"
      :aria-current="item.key === active ? 'page' : undefined"
      @click.prevent="$emit('select', item.key)"
    >
      <span class="ap-module-label">{{ item.label }}</span>
      <span v-if="item.count > 0" class="ap-badge-nav">{{ item.count }}</span>
      <span v-if="item.key === active" class="ap-active-caret" aria-hidden="true"></span>
    </a>
  </nav>
</template>

<script setup>
defineProps({ items: { type: Array, default: () => [] }, active: { type: String, default: '' } })
defineEmits(['select'])
</script>

<style scoped>
.ap-module-nav{display:flex;align-items:stretch;height:34px;background:var(--bg-nav,var(--ap-nav-bg,#0f1d2c));border-bottom:1px solid var(--border,var(--ap-border,#1e3550));padding-left:20px;gap:31px;overflow-x:auto;overflow-y:hidden;}
.ap-module-item{position:relative;display:inline-flex;align-items:center;font-size:12px;color:var(--text,#e8eef6);text-decoration:none;text-transform:uppercase;white-space:nowrap;padding:0;line-height:34px;}
.ap-module-item.active{color:#fff;}
.ap-module-label{line-height:1;}
.ap-badge-nav{position:absolute;top:2px;right:-12px;display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius:999px;background:var(--badge,#e5534b);color:#fff;font-size:11px;line-height:1;font-weight:600;pointer-events:none;}
.ap-active-caret{position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);width:0;height:0;border-left:6.5px solid transparent;border-right:6.5px solid transparent;border-bottom:6px solid var(--purple,#6a5acd);}
.ap-module-item:focus-visible{outline:2px solid var(--focus,#3b82f6);outline-offset:-2px;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.7);}
</style>
