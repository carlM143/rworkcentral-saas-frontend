<!--
  Dark / light switch for the SaaS website and Super Admin.
  Same storage key and circle animation as the HRIS (composables/useThemeTransition.ts),
  so the chosen theme follows the user between the website, Super Admin and the HRIS.
-->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Moon, Sun } from 'lucide-vue-next'
import { switchTheme } from '~/composables/useThemeTransition'

withDefaults(defineProps<{ light?: boolean }>(), { light: false })

const isDark = ref(false)

const apply = () => {
  document.documentElement.classList.toggle('dark', isDark.value)
  try { localStorage.setItem('hris-theme', isDark.value ? 'dark' : 'light') } catch { /* private mode */ }
}

onMounted(() => {
  let saved: string | null = null
  try { saved = localStorage.getItem('hris-theme') } catch { /* private mode */ }
  isDark.value = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  apply()
})

const toggle = (event: MouseEvent) =>
  switchTheme(event, () => {
    isDark.value = !isDark.value
    apply()
  })
</script>

<template>
  <button
    type="button"
    class="rw-icon-btn rw-theme-toggle"
    :class="{ 'is-light': light }"
    :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggle($event)"
  >
    <Transition name="theme-icon" mode="out-in">
      <Sun v-if="isDark" key="sun" :size="19" />
      <Moon v-else key="moon" :size="19" />
    </Transition>
  </button>
</template>

<style scoped>
.rw-theme-toggle.is-light { color: #d5e2f3; }
.rw-theme-toggle.is-light:hover { background: rgba(255, 255, 255, .1); color: #fff; }
</style>
