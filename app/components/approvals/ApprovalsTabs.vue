<template>
  <div class="ap-tabs" role="tablist" aria-label="Approval types">
    <button
      v-for="(tab, i) in tabs"
      :key="tab.key"
      role="tab"
      type="button"
      :aria-selected="tab.key === active"
      class="ap-tab"
      :class="{ active: tab.key === active }"
      :style="{ marginRight: gapFor(i) }"
      @click="$emit('select', tab.key)"
    >
      <span class="ap-tab-label">{{ tab.label }}</span>
      <span v-if="tab.count > 0" class="ap-tab-badge">{{ tab.count }}</span>
    </button>
  </div>
</template>

<script setup>
const props = defineProps({ tabs: { type: Array, default: () => [] }, active: { type: String, default: '' } })
defineEmits(['select'])
function gapFor(i) {
  const cur = props.tabs[i]?.key; const next = props.tabs[i + 1]?.key
  if (!next) return '0px'
  const wideAfter = ['LEAVE_ENCASHMENT', 'COMP_OFF', 'REGULARISATION']
  return wideAfter.includes(cur) ? '52px' : '48px'
}
</script>

<style scoped>
.ap-tabs{display:flex;align-items:stretch;height:38px;background:var(--bg-nav,var(--ap-nav-bg,#0f1d2c));border-bottom:1px solid var(--border,var(--ap-border,#1e3550));padding-left:24px;overflow-x:auto;overflow-y:hidden;}
.ap-tab{position:relative;display:inline-flex;align-items:center;height:38px;padding:0 12px;border:0;border-bottom:3px solid transparent;background:none;color:rgba(232,238,246,.85);font-size:14px;cursor:pointer;white-space:nowrap;margin-bottom:-1px;}
.ap-tab.active{color:#fff;border-bottom-color:var(--purple,#6a5acd);}
.ap-tab:focus-visible{outline:2px solid var(--focus,#3b82f6);outline-offset:0;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.7);}
.ap-tab-badge{position:absolute;top:3px;right:-2px;display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius:999px;background:var(--badge,#e5534b);color:#fff;font-size:11px;line-height:1;font-weight:600;pointer-events:none;}
</style>
