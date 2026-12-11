<template>
  <div class="p-2 h-[calc(100vh-4rem)] overflow-y-auto flex flex-col gap-2" data-testid="approvals-inbox-page">
    <div class="rounded-lg px-5 py-4 bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg flex items-center justify-between shrink-0">
      <div>
        <h2 class="text-lg font-semibold uppercase text-white/90">Approvals</h2>
        <p class="text-xs text-white/55">Review and action pending approval requests.</p>
      </div>
    </div>
    <ApprovalsInbox ref="inbox" @refresh="onRefresh" />
  </div>
</template>

<script setup>
definePageMeta({ layout: 'organization' })

function onRefresh() {
  // reserved for cross-widget counters if needed later
}
</script>
