<template>
  <div class="disk-modal library-mask" @click.self="dismiss">
    <div class="disk-modal__backdrop" aria-hidden="true"></div>
    <section v-modal-focus role="dialog" aria-modal="true" tabindex="-1"
      :aria-label="title" class="disk-modal__panel library" :class="{ wide: searching }"
      @keydown.esc.stop="!$event.isComposing && dismiss()">
      <header>
        <h2>{{ title }}</h2>
        <button type="button" class="close-library" :aria-label="t('common.close')" :disabled="busy" @click="dismiss">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M6 6l12 12M6 18L18 6"/>
          </svg>
        </button>
      </header>
      <div v-if="searching" class="search-box">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
        </svg>
        <input ref="field" v-model="query" type="search" maxlength="100" autocomplete="off"
          :placeholder="t('library.placeholder')" :aria-label="t('library.placeholder')" :readonly="busy">
      </div>
      <div v-if="!searching && groups[0]?.items.length" class="actions">
        <button :disabled="busy" @click="askAll(false)">{{ t('library.restoreAll') }}</button>
        <button class="purge" :disabled="busy" @click="askAll(true)">{{ t('library.deleteAll') }}</button>
      </div>
      <p v-if="busy" role="status">{{ t('library.working') }}</p>
      <p v-if="notice" class="notice" role="alert">{{ notice }}</p>
      <p v-if="searching && !query.trim()" class="hint">{{ t('library.hint') }}</p>
      <div v-else ref="results" class="results" :class="{ split: searching }">
        <section v-for="group in groups" :key="group.scope" class="group" :aria-busy="group.loading">
          <h3 v-if="searching">{{ t('library.' + group.scope) }}</h3>
          <article v-for="item in group.items" :key="itemKey(item)">
            <component :is="group.scope === 'disk' ? 'button' : 'div'" class="info"
              :disabled="busy" @click="group.scope === 'disk' && locate(item)">
              <span v-if="item.directory" class="folder">{{ t('library.folder') }}</span>
              <strong dir="auto">{{ item.name }}</strong>
              <span v-if="item.fuzzy" class="fuzzy">{{ t('library.fuzzy') }}</span>
              <small>{{ item.originalPath ? t('library.original') + ' ' : '' }}{{ item.originalPath || item.path }}</small>
              <small v-if="item.originalPath && item.path !== item.originalPath">{{ t('library.destination') }} {{ item.path }}</small>
              <small v-if="item.deletedAt">{{ item.deletedAt }}</small>
            </component>
            <div class="actions">
              <button v-if="group.scope === 'disk'" :disabled="busy" @click="locate(item)">
                {{ t(item.directory ? 'library.open' : 'library.locate') }}
              </button>
              <template v-else>
                <button :disabled="busy" @click="restore(item)">{{ t('library.restore') }}</button>
                <button v-if="!searching" class="purge" :disabled="busy" @click="ask(item)">{{ t('library.purge') }}</button>
              </template>
            </div>
          </article>
          <div class="status" role="status">
            <template v-if="group.loading || group.waiting">{{ t('library.loading') }}</template>
            <template v-else-if="group.error">
              {{ group.error }} <button :disabled="busy" @click="load(group)">{{ t('library.retry') }}</button>
            </template>
            <button v-else-if="group.next" :disabled="busy" @click="load(group)">{{ t('library.more') }}</button>
            <template v-else-if="!group.items.length">{{ t(searching ? 'library.empty' : 'library.trashEmpty') }}</template>
          </div>
        </section>
      </div>
      <dialog ref="confirm" class="confirm-purge" :aria-label="confirmLabel" @keydown.stop @close="target = null">
        <h2>{{ confirmLabel }}</h2>
        <p v-if="target?.snapshot">{{ t(target.purge ? 'library.deleteAllPrompt' : 'library.restoreAllPrompt', { count: target.count }) }}</p>
        <template v-else>
          <p dir="auto">{{ target?.name }}</p>
          <small>{{ t('library.original') }} {{ target?.originalPath }}</small>
          <small>{{ target?.deletedAt }}</small>
          <p>{{ t('library.warning') }}</p>
        </template>
        <div class="actions">
          <button autofocus @click="confirm.close()">{{ t('common.cancel') }}</button>
          <button :class="{ purge: target?.purge }" @click="confirmAction">{{ confirmLabel }}</button>
        </div>
      </dialog>
    </section>
  </div>
</template>

<script setup>
/* global defineProps, defineEmits */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import $ from 'jquery';
import { BASE_URL } from '@/config';
import { getCurrentLanguage, getHttpErrorMessage } from '@/utils/http';
import vModalFocus from '@/utils/modalFocus';
import ElMessage from '@/utils/message';

const props = defineProps({ mode: { type: String, required: true } });
const emit = defineEmits(['close', 'located', 'refresh']);
const { t } = useI18n();
const searching = props.mode === 'search';
const title = computed(() => t(searching ? 'library.search' : 'library.trash'));
const field = ref(null);
const query = ref('');
const groups = ref([]);
const busy = ref(false);
const notice = ref('');
const confirm = ref(null);
const target = ref(null);
const confirmLabel = computed(() => t(!target.value?.snapshot ? 'library.purge'
  : target.value.purge ? 'library.deleteAll' : 'library.restoreAll'));
const results = ref(null);
const requests = new Set();
let timer;
let disposed = false;

function dismiss() {
  if (!busy.value && !confirm.value?.open) emit('close');
}

function post(path, data) {
  return $.ajax({ url: BASE_URL + '/api/' + path + '/', type: 'POST',
    data: { ...data, language: getCurrentLanguage() } });
}

function check(response) {
  if (response?.error_message !== 'success') throw new Error(response?.error_message || t('common.unknownError'));
  return response;
}

function message(error) {
  return error instanceof Error ? error.message : getHttpErrorMessage(t, error?.status);
}

function itemKey(item) {
  return (item.directory ? 'directory-' : 'file-') + item.id;
}

async function load(group) {
  if (group.loading || disposed) return;
  group.waiting = false;
  group.loading = true;
  group.error = '';
  const xhr = post('file/search', { scope: group.scope, q: query.value.trim(), cursor: group.next });
  requests.add(xhr);
  try {
    const page = check(await xhr);
    // A superseded request can only touch its own detached group.
    const seen = new Set(group.items.map(itemKey));
    group.items.push(...page.items.filter(item => !seen.has(itemKey(item))));
    group.next = page.next;
  } catch (error) {
    group.error = message(error);
  } finally {
    requests.delete(xhr);
    group.loading = false;
  }
}

function reset() {
  clearTimeout(timer);
  requests.forEach(xhr => xhr.abort());
  groups.value = [];
  if (searching && !query.value.trim()) return;
  results.value?.querySelectorAll('.group').forEach(element => { element.scrollTop = 0; });
  groups.value = (searching ? ['disk', 'trash'] : ['trash']).map(scope =>
    ({ scope, items: [], waiting: true, next: '', loading: false, error: '' }));
  if (results.value) results.value.scrollTop = 0;
  timer = setTimeout(() => groups.value.forEach(load), searching ? 260 : 0);
}

watch(query, () => { notice.value = ''; reset(); });
onMounted(() => { field.value?.focus(); reset(); });
onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(timer);
  requests.forEach(xhr => xhr.abort());
});

async function run(action) {
  if (busy.value) return;
  busy.value = true;
  notice.value = '';
  try {
    await action();
  } catch (error) {
    if (!disposed) {
      notice.value = message(error);
      reset();
    }
  } finally {
    busy.value = false;
  }
}

// Verify the target and its breadcrumbs in one listing before changing the disk.
async function openResult(item) {
  const directoryId = item.directory ? item.id : item.parentId;
  const listing = check(await post('directory/id', { parent_id: directoryId }));
  const found = item.directory
    ? listing.paths?.at(-2)?.id === item.parentId
    : listing.files?.some(file => file.id === item.id);
  if (listing.paths?.at(-1)?.id !== directoryId || !found) {
    throw new Error(t('library.changed'));
  }
  if (!disposed) emit('located', listing, item.directory ? null : itemKey(item));
}

function locate(item) {
  run(() => openResult(item));
}

function restore(item) {
  run(async () => {
    const restored = check(await post('file/restore', { id: item.id, revision: item.revision }));
    if (disposed) return;
    ElMessage.success(t('library.restored', { name: restored.name }));
    try {
      await openResult(restored);
    } catch {
      if (!disposed) emit('refresh');
      throw new Error(t('library.restoredRefresh'));
    }
  });
}

function ask(item) {
  target.value = { purge: true, ...item };
  confirm.value.showModal();
}

function askAll(purge) {
  run(async () => {
    const { snapshot, count } = check(await post('file/trash-summary'));
    if (disposed) return;
    if (!count) return reset();
    ask({ snapshot, count, purge });
  });
}

function confirmAction() {
  const item = target.value;
  if (!item || busy.value) return;
  confirm.value.close();
  run(async () => {
    if (item.snapshot) {
      check(await post(item.purge ? 'file/delete-all' : 'file/restore-all', { snapshot: item.snapshot }));
      if (disposed) return;
      if (!item.purge) emit('refresh');
      ElMessage.success(t(item.purge ? 'library.purgedAll' : 'library.restoredAll', { count: item.count }));
      reset();
      return;
    }
    check(await post('file/delete', { id: item.id, revision: item.revision }));
    if (disposed) return;
    const group = groups.value[0];
    group.items = group.items.filter(row => row.id !== item.id);
    if (!group.items.length && group.next) load(group);
    ElMessage.success(t('library.purged'));
  });
}
</script>

<style scoped>
.library-mask { align-items: center; padding-block: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-bottom)); }
.library.disk-modal__panel {
  display: flex; flex-direction: column; width: min(100%, 40rem);
  max-height: 84dvh; padding: 20px; gap: 14px; border-radius: 22px;
  color: var(--text-primary); box-shadow: var(--shadow-medium); overflow: hidden;
}
.library.wide { width: min(100%, 64rem); height: min(78dvh, 44rem); }
header, .actions, .search-box { display: flex; align-items: center; gap: 8px; }
header { justify-content: space-between; }
h2, h3, p { margin: 0; }
h2 { font-size: 1.18rem; font-weight: 720; }
h3 { font-size: .94rem; font-weight: 680; margin: 0 0 10px 3px; }
button { border: 0; background: none; border-radius: 10px; color: var(--text-accent); font-size: .88rem; font-weight: 600; min-height: 36px; padding: 6px 10px; }
button:not(.info) { background: var(--surface-accent); }
button.close-library { color: var(--text-secondary); background: var(--surface-soft); }
button.purge, .notice { color: var(--danger); }
button.purge { background: color-mix(in srgb, var(--danger) 9%, transparent); }
button:disabled { opacity: .55; }
button:focus-visible, .search-box:focus-within { outline: 2px solid var(--accent); outline-offset: 1px; }
.search-box { padding: 0 14px; border-radius: 14px; background: var(--surface-soft); color: var(--text-secondary); }
input { width: 100%; min-width: 0; height: 46px; outline: none; border: 0; background: transparent; color: var(--text-primary); }
.hint, .status { text-align: center; color: var(--text-secondary); font-size: .9rem; padding: 18px 0; }
.hint { margin: auto; }
.results, .split .group { min-height: 0; min-width: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; flex: 1; }
.group { padding: 3px; }
article { display: flex; align-items: center; gap: 10px; background: var(--surface-card-muted); border-radius: 15px; margin-bottom: 8px; padding: 12px; }
.info { flex: 1; min-width: 0; text-align: start; padding: 0; color: var(--text-primary); overflow-wrap: anywhere; font-size: .94rem; }
button.info:hover { color: var(--text-accent); }
small { display: block; font-weight: 400; margin-top: 4px; color: var(--text-secondary); line-height: 1.4; white-space: pre-wrap; }
.folder { color: var(--text-accent); background: var(--surface-accent); border-radius: 6px; padding: 3px 6px; margin-inline-end: 6px; font-size: .75rem; }
.fuzzy { font-size: .72rem; color: var(--text-accent); margin-inline-start: 6px; }
.actions { justify-content: flex-end; flex-wrap: wrap; }
.status:empty { display: none; }
.confirm-purge { width: min(90vw, 26rem); border: 0; box-shadow: var(--shadow-medium); color: var(--text-primary); background: var(--surface-card-strong); padding: 22px; border-radius: 20px; }
.confirm-purge::backdrop { background: var(--modal-backdrop-raised); backdrop-filter: blur(5px); }
.confirm-purge p { margin: 12px 0; }
.confirm-purge { overflow-wrap: anywhere; }
@media (hover:hover) { button:not(.info):enabled:hover { filter: brightness(.95); } }
@media (max-width: 760px) {
  .library.disk-modal__panel { padding: 14px; gap: 10px; }
  .split { grid-template-columns: 1fr; grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .split .group { border-radius: 12px; }
  .split .group h3 { position: sticky; top: -3px; padding: 6px 0; background: var(--surface-card-strong); }
  article { flex-wrap: wrap; padding: 10px; }
  .info { flex-basis: 10rem; }
  .actions { margin-inline-start: auto; }
}
@media (max-height: 500px) { .library.wide { height: 92dvh; max-height: 92dvh; } .split { display: block; } .split .group { overflow: visible; } }
</style>
