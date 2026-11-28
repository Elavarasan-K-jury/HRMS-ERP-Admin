<template>
  <div class="emp-shell" :class="{ 'sidebar-open': mobileSidebar }">
    <div class="shell-grid">
      <!-- Logo block -->
      <NuxtLink to="/employee" class="logo-block" aria-label="Home">
        <span class="logo-text">jurysoft</span>
      </NuxtLink>

      <!-- Top bar -->
      <header class="topbar">
        <div class="topbar-left">
          <span class="company-name">JURYSOFT GLOBAL</span>
          <div class="search-wrap">
            <Icon name="lucide:search" class="search-icon" />
            <input ref="searchRef" v-model="search" type="text" class="search-input" placeholder="Search employees or actions (Ex: Apply Leave)" @focus="searchOpen=true" @keydown.esc="searchOpen=false" />
            <span class="kbd-chip">⌘ + K</span>
            <div v-if="searchOpen" class="search-dd">
              <button v-for="a in filteredActions" :key="a.label" type="button" class="search-item" @mousedown.prevent="runAction(a)">{{ a.label }}</button>
            </div>
          </div>
        </div>
        <div class="topbar-right">
          <button type="button" class="icon-btn" aria-label="Notifications">
            <Icon name="lucide:bell" class="w-5 h-5" />
            <span v-if="unreadCount" class="notif-badge">{{ unreadCount }}</span>
          </button>
          <div class="relative">
            <button type="button" class="avatar-btn" @click="avatarOpen=!avatarOpen" aria-haspopup="menu" :aria-expanded="avatarOpen">
              <span class="avatar">{{ initials }}</span>
            </button>
            <div v-if="avatarOpen" class="avatar-menu">
              <NuxtLink to="/employee/profile" class="menu-item" @click="avatarOpen=false">Profile</NuxtLink>
              <button type="button" class="menu-item menu-item--soon" aria-disabled="true" title="Coming soon">Settings <span class="soon-tag">soon</span></button>
              <button type="button" class="menu-item" @click="logout">Logout</button>
            </div>
          </div>
          <button type="button" class="mobile-hamburger" @click="mobileSidebar=!mobileSidebar" aria-label="Open menu">
            <Icon name="lucide:menu" class="w-5 h-5" />
          </button>
        </div>
      </header>

      <!-- Sidebar -->
      <aside class="sidebar" aria-label="Primary">
        <nav class="sidebar-nav">
          <template v-for="item in sidebarItems" :key="item.label">
            <div v-if="item.children" class="sidebar-group" @mouseenter="hoveredGroup=item.label" @mouseleave="hoveredGroup=null">
              <button type="button" class="sidebar-item" :class="{ active: isSidebarActive(item) }" @click="toggleSidebarGroup(item.label)">
                <span class="sidebar-icon-wrap">
                  <Icon :name="item.icon" class="sidebar-icon" />
                  <span v-if="item.badge" class="sidebar-badge">{{ item.badge }}</span>
                </span>
                <span class="sidebar-label">{{ item.label }}</span>
                <Icon name="lucide:chevron-down" class="sidebar-chevron" :class="{ open: isGroupOpen(item.label) }" />
              </button>
              <div v-if="isGroupOpen(item.label)" class="sidebar-children">
                <NuxtLink v-for="c in item.children" :key="c.to" :to="c.to" class="sidebar-child" :class="{ active: route.path === c.to || route.path.startsWith(c.to + '/') }" @click="mobileSidebar=false">
                  <Icon :name="c.icon" class="sidebar-child-icon" />
                  <span class="sidebar-child-label">{{ c.label }}</span>
                </NuxtLink>
              </div>
            </div>
            <NuxtLink v-else :to="item.to" class="sidebar-item" :class="{ active: isSidebarActive(item) }" :aria-current="isSidebarActive(item)?'page':undefined" @click="mobileSidebar=false">
              <span class="sidebar-icon-wrap">
                <Icon :name="item.icon" class="sidebar-icon" />
                <span v-if="item.badge" class="sidebar-badge">{{ item.badge }}</span>
              </span>
              <span class="sidebar-label">{{ item.label }}</span>
            </NuxtLink>
          </template>
        </nav>
      </aside>

      <!-- Main content -->
      <div class="main-area">
        <!-- Module nav -->
        <nav class="module-nav" aria-label="Module">
          <template v-for="m in moduleItems" :key="m.label">
            <button v-if="m.placeholder" type="button" class="module-item module-item--soon" aria-disabled="true" title="Coming soon">
              {{ m.label }}
              <span class="soon-tag">soon</span>
            </button>
            <NuxtLink v-else :to="m.to" class="module-item" :class="{ active: isModuleActive(m) }" :aria-current="isModuleActive(m)?'page':undefined">
              {{ m.label }}
              <span v-if="isModuleActive(m)" class="module-triangle" aria-hidden="true"></span>
            </NuxtLink>
          </template>
        </nav>

        <!-- Sub-tabs -->
        <div class="subtabs" v-if="subTabs.length">
          <NuxtLink v-for="t in subTabs" :key="t.to" :to="t.to" class="subtab" :class="{ active: isSubTabActive(t) }" :aria-current="isSubTabActive(t)?'page':undefined">
            {{ t.label }}
            <span v-if="isSubTabActive(t)" class="subtab-underline" aria-hidden="true"></span>
          </NuxtLink>
        </div>

        <main class="page-content">
          <slot />
        </main>
      </div>
    </div>
    <div v-if="mobileSidebar" class="mobile-overlay" @click="mobileSidebar=false"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/shared/auth.store'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const search = ref('')
const searchOpen = ref(false)
const searchRef = ref(null)
const avatarOpen = ref(false)
const mobileSidebar = ref(false)
const openGroups = ref(['Me'])
const hoveredGroup = ref(null)
function isGroupOpen(label){ return openGroups.value.includes(label) || hoveredGroup.value===label }
const unreadCount = ref(0)

const initials = computed(() => {
  const name = auth.user?.full_name || auth.user?.name || 'TN'
  return name.split(' ').filter(Boolean).map(p=>p[0]).slice(0,2).join('').toUpperCase() || 'TN'
})

const sidebarItems = [
  { label: 'Home', to: '/employee', icon: 'lucide:home' },
  { label: 'Me', to: '/employee', icon: 'lucide:user', match: ['/employee','/employee/leave','/employee/attendance','/employee/holidays','/employee/expense','/employee/profile'], children: [
      { label: 'Attendance', to: '/employee/attendance', icon: 'lucide:clock-3' },
      { label: 'Leave', to: '/employee/leave/summary', icon: 'lucide:calendar' },
  ] },
]

const moduleItems = [
  { label: 'ATTENDANCE', to: '/employee/attendance' },
  { label: 'LEAVE', to: '/employee/leave/summary' },
  { label: 'PERFORMANCE', to: '/employee/performance', placeholder: true },
  { label: 'EXPENSES & TRAVEL', to: '/employee/expense' },
  { label: 'APPS', to: '/employee/apps', placeholder: true },
]

const subTabs = computed(() => {
  if (route.path.startsWith('/employee/leave') || route.path === '/employee') return [{ label: 'Summary', to: '/employee/leave/summary' }]
  if (route.path.startsWith('/employee/attendance')) return [{ label: 'Logs', to: '/employee/attendance/logs' }, { label: 'Calendar', to: '/employee/attendance/calendar' }, { label: 'Requests', to: '/employee/attendance/requests' }, { label: 'Overtime', to: '/employee/attendance/overtime' }]
  return []
})

function isSidebarActive(item) {
  const p = route.path
  if (item.match) return item.match.some(m => m === '/employee' ? p === '/employee' || p === '/employee/leave' : p === m || p.startsWith(m + '/'))
  return p === item.to || p.startsWith(item.to + '/')
}
function isModuleActive(m) {
  const p = route.path
  if (m.label === 'LEAVE') return p === '/employee' || p.startsWith('/employee/leave')
  if (m.label === 'ATTENDANCE') return p.startsWith('/employee/attendance')
  if (m.label === 'EXPENSES & TRAVEL') return p.startsWith('/employee/expense')
  return p === m.to || p.startsWith(m.to + '/')
}
function isSubTabActive(t) { return route.path === t.to || route.path === t.to + '/' || (t.to.endsWith('/logs') && route.path === '/employee/attendance') }
function toggleSidebarGroup(label) { if (openGroups.value.includes(label)) openGroups.value = openGroups.value.filter(l => l !== label); else openGroups.value.push(label) }

const actions = [
  { label: 'Apply Leave', to: '/employee/leave' },
  { label: 'Request Partial Day', to: '/employee/attendance/requests' },
  { label: 'Clock In/Out', to: '/employee/attendance' },
  { label: 'Open Attendance', to: '/employee/attendance' },
]
const filteredActions = computed(() => {
  const q = search.value.toLowerCase().trim()
  return q ? actions.filter(a => a.label.toLowerCase().includes(q)) : actions
})
function runAction(a) { searchOpen.value = false; search.value = ''; router.push(a.to) }
function logout() { avatarOpen.value = false; auth.logout?.('/login') }

function onKey(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.value?.focus(); searchOpen.value = true }
  if (e.key === 'Escape') { avatarOpen.value = false; searchOpen.value = false }
}
function onDoc(e) {
  if (!e.target.closest('.avatar-btn') && !e.target.closest('.avatar-menu')) avatarOpen.value = false
  if (!e.target.closest('.search-wrap')) searchOpen.value = false
}
onMounted(() => { document.addEventListener('keydown', onKey); document.addEventListener('click', onDoc) })
onBeforeUnmount(() => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onDoc) })
watch(() => route.path, () => { mobileSidebar.value = false; avatarOpen.value = false })
</script>

<style scoped>
.emp-shell{--blue-bar:#2d6bc9;--bg-page:#0b1520;--bg-nav:#0f1d2c;--bg-sidebar:#0f1d2c;--sidebar-active:#1a2a3d;--card:#0f1c2b;--border:#1e3550;--text:#e8eef6;--muted:#9fb0c3;--link:#4aa3f0;--accent:#2d6bc9;--btn-primary:#7bbcff;--btn-primary-text:#0b1520;--bar-purple:#8e7fc0;--salmon:#e08a85;--chart-blue:#6b9bd0;--icon-bg:#16263a;color:var(--text);background:var(--bg-page);min-height:100vh;font-family:Inter,system-ui,-apple-system,sans-serif;}
.shell-grid{display:grid;grid-template-columns:220px 1fr;grid-template-rows:48px 1fr;min-height:100vh;}
.logo-block{background:var(--blue-bar);display:flex;align-items:center;justify-content:center;text-decoration:none;border-right:1px solid rgba(255,255,255,.08);}
.logo-text{color:#fff;font-weight:700;font-size:14px;letter-spacing:.5px;text-transform:lowercase;}
.topbar{background:var(--blue-bar);display:flex;align-items:center;justify-content:space-between;padding:0 16px 0 14px;gap:16px;min-width:0;}
.topbar-left{display:flex;align-items:center;gap:16px;min-width:0;flex:1;}
.company-name{color:#fff;font-size:14px;letter-spacing:.3px;text-transform:uppercase;white-space:nowrap;}
.search-wrap{position:relative;width:360px;max-width:100%;flex-shrink:1;}
.search-icon{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--muted);}
.search-input{width:100%;height:34px;border-radius:999px;background:var(--bg-nav);border:1px solid transparent;color:var(--text);font-size:13px;padding:0 72px 0 34px;outline:none;}
.search-input:focus{border-color:rgba(74,163,240,.5);}
.search-input::placeholder{color:var(--muted);}
.kbd-chip{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:#1a2a3d;color:var(--muted);font-size:11px;padding:2px 8px;border-radius:6px;}
.search-dd{position:absolute;top:calc(100% + 6px);left:0;right:0;background:var(--card);border:1px solid var(--border);border-radius:4px;padding:4px;z-index:50;box-shadow:0 12px 30px rgba(0,0,0,.4);}
.search-item{display:block;width:100%;text-align:left;padding:8px 10px;font-size:13px;color:var(--text);border-radius:3px;}
.search-item:hover{background:rgba(255,255,255,.06);}
.topbar-right{display:flex;align-items:center;gap:12px;}
.icon-btn{position:relative;color:#fff;width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;}
.icon-btn:hover{background:rgba(255,255,255,.1);}
.notif-badge{position:absolute;top:2px;right:1px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;line-height:16px;text-align:center;}
.avatar-btn{display:inline-flex;}
.avatar{width:32px;height:32px;border-radius:999px;background:#d8f0e4;color:#0b1520;font-size:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.8);}
.avatar-menu{position:absolute;right:0;top:calc(100% + 8px);background:var(--card);border:1px solid var(--border);border-radius:4px;min-width:160px;padding:4px;z-index:50;box-shadow:0 12px 30px rgba(0,0,0,.4);}
.menu-item{display:block;width:100%;text-align:left;padding:8px 10px;font-size:13px;color:var(--text);border-radius:3px;text-decoration:none;}
.menu-item:hover{background:rgba(255,255,255,.06);}
.mobile-hamburger{display:none;color:#fff;width:32px;height:32px;align-items:center;justify-content:center;border-radius:6px;}
.sidebar{background:var(--bg-sidebar);border-right:1px solid var(--border);overflow-y:auto;}
.sidebar-nav{display:flex;flex-direction:column;padding:8px 0;}
.sidebar-item{height:48px;display:flex;flex-direction:row;align-items:center;gap:12px;padding:0 16px;color:var(--muted);text-decoration:none;position:relative;border:none;background:transparent;width:100%;cursor:pointer;}
.sidebar-item:hover{background:#14253a;color:var(--text);}
.sidebar-item.active{background:var(--sidebar-active);color:#fff;}
.sidebar-icon-wrap{position:relative;display:inline-flex;}
.sidebar-icon{width:24px;height:24px;}
.sidebar-badge{position:absolute;top:-4px;right:-6px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;line-height:16px;text-align:center;}
.sidebar-label{font-size:13px;line-height:1;white-space:nowrap;flex:1;}
.sidebar-chevron{width:16px;height:16px;margin-left:auto;color:var(--muted);transition:transform .18s ease;}
.sidebar-chevron.open{transform:rotate(180deg);}
.sidebar-group{position:relative;}
.sidebar-children{display:flex;flex-direction:column;padding:2px 8px 8px 8px;gap:2px;}
.sidebar-child{display:flex;align-items:center;gap:10px;padding:9px 12px 9px 36px;color:var(--muted);text-decoration:none;font-size:13px;border-radius:8px;transition:background .15s,color .15s;}
.sidebar-child:hover{background:#14253a;color:var(--text);}
.sidebar-child.active{background:var(--sidebar-active);color:#fff;}
.sidebar-child-icon{width:16px;height:16px;}
.sidebar-child-label{font-size:12px;}
.main-area{min-width:0;display:flex;flex-direction:column;background:var(--bg-page);}
.module-nav{height:36px;background:var(--bg-nav);border-bottom:1px solid var(--border);display:flex;align-items:stretch;gap:32px;padding:0 14px 0 16px;overflow-x:auto;}
.module-item{position:relative;display:inline-flex;align-items:center;color:var(--muted);font-size:11px;letter-spacing:.3px;text-transform:uppercase;text-decoration:none;white-space:nowrap;}
.module-item.active{color:#fff;}
.module-item--soon{cursor:default;opacity:.55;background:transparent;border:0;font:inherit;}
.soon-tag{margin-left:6px;font-size:9px;letter-spacing:.4px;text-transform:lowercase;color:#9fb0c3;border:1px solid var(--border);border-radius:4px;padding:0 4px;line-height:14px;}
.menu-item--soon{cursor:default;opacity:.55;display:flex;align-items:center;justify-content:space-between;gap:8px;}
.module-triangle{position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:7px solid var(--accent);}
.subtabs{height:40px;background:var(--bg-nav);border-bottom:1px solid var(--border);display:flex;align-items:stretch;padding:0 14px 0 16px;}
.subtab{position:relative;display:inline-flex;align-items:center;color:#fff;font-size:13px;text-decoration:none;padding:0 4px;}
.subtab-underline{position:absolute;left:-4px;right:-4px;bottom:-1px;height:3px;background:var(--accent);}
.page-content{padding:20px 12px 32px 20px;flex:1;min-width:0;}
.mobile-overlay{display:none;}
@media (max-width:1023px){
  .shell-grid{grid-template-columns:1fr;grid-template-rows:48px 1fr;}
  .logo-block{display:none;}
  .sidebar{position:fixed;top:48px;left:0;bottom:0;width:220px;z-index:60;transform:translateX(-100%);transition:transform .2s;}
  .sidebar-open .sidebar{transform:translateX(0);}
  .mobile-overlay{display:block;position:fixed;inset:48px 0 0 0;background:rgba(0,0,0,.45);z-index:55;}
  .mobile-hamburger{display:inline-flex;}
  .company-name{display:none;}
  .search-wrap{width:100%;max-width:360px;}
  .page-content{padding:20px;}
}
@media (max-width:640px){.search-wrap{display:none;}.module-nav{gap:18px;}}
</style>
