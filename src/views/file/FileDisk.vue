<template>
    <div class="container content-field file-disk-page" v-if="is_logined"
      :class="{ selecting }" @keydown="handleSelectionKey">
        <div class="card-body disk-card-body">
          <div v-if="selecting" class="batch-toolbar">
            <strong role="status">{{ batchStatus || t('library.selected', { count: chosen.size }) }}</strong>
            <template v-if="!batchStatus">
              <button :title="t('library.selectionHint')" @click="toggleAll">{{ t(chosen.size === files.length ? 'library.deselect' : 'library.selectAll') }}</button>
              <button :disabled="!chosen.size" @click="downloadSelection">{{ t(chosen.size === 1 ? 'fileDisk.downloadFile' : 'library.zip') }}</button>
              <button class="danger" :disabled="!chosen.size"
                @click="openDeleteDialog('batch', null, t('library.selected', { count: chosen.size }))">
                {{ t('fileDisk.deleteFile') }}
              </button>
            </template>
            <button v-if="!moving" @click="exitSelection">{{ t('common.cancel') }}</button>
          </div>
          <div v-else class="disk-toolbar">
            <div class="breadcrumb-wrapper">
              <div class="breadcrumb-actions">
                <button
                  type="button"
                  class="icon-action icon-action--plain desktop-parent-action"
                  :title="t('fileDisk.goParentDirectory')"
                  :aria-label="t('fileDisk.goParentDirectory')"
                  :disabled="!can_go_parent_directory"
                  @click="goToParentDirectory"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-up">
                    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                    <path d="M12 5l0 14" />
                    <path d="M18 11l-6 -6" />
                    <path d="M6 11l6 -6" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="icon-action icon-action--plain"
                  :aria-label="t('fileDisk.root')"
                  @click="goToRootDirectory"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-home">
                    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                    <path d="M5 12l-2 0l9 -9l9 9l-2 0" />
                    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" />
                    <path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" />
                  </svg>
                </button>
              </div>
              <nav ref="breadcrumbs" class="breadcrumb-scroll" :aria-label="t('fileDisk.path')">
                <template v-for="path in paths" :key="path.level">
                  <span v-if="path.level" aria-hidden="true" class="path-separator">›</span>
                  <button
                    type="button"
                    class="breadcrumb-item-text"
                    :aria-current="path.level === path_level ? 'page' : undefined"
                    :title="displayPathName(path.name)"
                    @click="refresh(path.level, path.id, path.name, true)"
                  >{{ displayPathName(path.name) }}</button>
                </template>
              </nav>
            </div>
            <div class="page-actions">
              <button
                type="button"
                class="icon-action icon-action--upload"
                :title="t('fileDisk.openUploadDialog')"
                :aria-label="t('fileDisk.openUploadDialog')"
                @click="openUploadDialog('Dir')"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
                  <path d="M7 9l5 -5l5 5" />
                  <path d="M12 4l0 12" />
                </svg>
              </button>
              <button type="button" class="icon-action" aria-haspopup="dialog"
                :title="t('library.search')" :aria-label="t('library.search')" :disabled="moving" @click="libraryMode = 'search'">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
                </svg>
              </button>
              <button v-if="files.length" type="button" class="icon-action" :title="t('library.select')"
                :aria-label="t('library.select')" :disabled="moving" @click="startSelection">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3 3 7-7"/>
                </svg>
              </button>
              <!-- Mobile sort trigger -->
              <button
                type="button"
                class="icon-action mobile-sort-trigger"
                :class="{ 'mobile-sort-trigger--active': !is_default_sort }"
                :aria-label="mobile_sort_trigger_label"
                :title="mobile_sort_trigger_label"
                aria-haspopup="dialog"
                :aria-expanded="mobile_sort_visible"
                @click="openMobileSortSheet"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M14 9l3 -3l3 3" />
                  <path d="M5 5.5a.5 .5 0 0 1 .5 -.5h4a.5 .5 0 0 1 .5 .5v4a.5 .5 0 0 1 -.5 .5h-4a.5 .5 0 0 1 -.5 -.5l0 -4" />
                  <path d="M5 14.5a.5 .5 0 0 1 .5 -.5h4a.5 .5 0 0 1 .5 .5v4a.5 .5 0 0 1 -.5 .5h-4a.5 .5 0 0 1 -.5 -.5l0 -4" />
                  <path d="M17 6v12" />
                </svg>
              </button>
              <button
                type="button"
                class="icon-action mobile-parent-action"
                :title="t('fileDisk.goParentDirectory')"
                :aria-label="t('fileDisk.goParentDirectory')"
                :disabled="!can_go_parent_directory"
                @click="goToParentDirectory"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="icon-action__svg"
                >
                  <path d="M12 5l0 14" />
                  <path d="M18 11l-6 -6" />
                  <path d="M6 11l6 -6" />
                </svg>
              </button>
              <button type="button" class="icon-action" aria-haspopup="dialog"
                :title="t('library.trash')" :aria-label="t('library.trash')" :disabled="moving" @click="libraryMode = 'trash'">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3M10 11v5M14 11v5"/>
                </svg>
              </button>
              <button
                type="button"
                class="icon-action"
                :title="t('fileDisk.refreshDirectory')"
                :aria-label="t('fileDisk.refreshDirectory')"
                @click="refreshCurrentPath"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
                  <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
                </svg>
              </button>
            </div>
          </div>

          <el-drawer
            v-model="mobile_sort_visible"
            append-to-body
            direction="btt"
            size="auto"
            :title="t('fileDisk.sortOptionsTitle')"
            :with-header="false"
            class="mobile-sort-drawer"
            modal-class="mobile-sort-mask"
          >
            <div class="mobile-sort-sheet">
              <div class="mobile-sort-sheet__handle" aria-hidden="true"></div>
              <div class="mobile-sort-sheet__header">
                <div class="mobile-sort-sheet__title">{{ t('fileDisk.sortOptionsTitle') }}</div>
                <div class="mobile-sort-sheet__current">{{ t('fileDisk.sortCurrentLabel', { label: mobile_current_sort_label }) }}</div>
              </div>

              <div class="mobile-sort-sheet__options">
                <button
                  v-for="option in mobile_sort_options"
                  :key="option.id"
                  type="button"
                  class="mobile-sort-option"
                  :class="{ 'is-active': isMobileSortOptionActive(option) }"
                  :aria-pressed="isMobileSortOptionActive(option)"
                  @click="applyMobileSortOption(option)"
                >
                  <span class="mobile-sort-option__label">{{ option.label }}</span>
                  <span class="mobile-sort-option__check" aria-hidden="true">
                    <svg v-if="isMobileSortOptionActive(option)" xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3-3a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0"/>
                    </svg>
                  </span>
                </button>
              </div>
            </div>
          </el-drawer>
          <div class="disk-results" :aria-busy="directoryLoading">
            <span v-if="directoryHint" class="notes-busy-line" aria-hidden="true"></span>
            <div v-if="directoryLoading" class="directory-loading">
              <template v-if="directoryHint">
                <div class="entry-row entry-row--header skeleton-heading" role="status">
                  {{ directory_feedback_message }}
                </div>
                <div v-for="n in 3" :key="n" class="entry-card entry-card--file" aria-hidden="true">
                  <div class="entry-row skeleton-row">
                    <span class="entry-name"><i></i></span>
                    <span class="entry-meta entry-meta--created"><i></i></span>
                    <span class="entry-meta entry-meta--updated"><i></i></span>
                    <span class="entry-actions"><i></i><i></i><i></i></span>
                  </div>
                </div>
              </template>
            </div>
            <div
              v-else-if="show_directory_feedback"
              class="directory-feedback"
              :class="directory_feedback_tone"
              :role="directory_feedback_tone === 'directory-feedback--error' ? 'alert' : 'status'"
              :aria-live="directory_feedback_tone === 'directory-feedback--error' ? 'assertive' : 'polite'"
              aria-atomic="true"
            >
              <svg v-if="directory_feedback_tone === 'directory-feedback--empty'"
                class="directory-empty-icon" width="48" height="48" viewBox="0 0 48 48"
                fill="none" aria-hidden="true">
                <rect width="48" height="48" rx="14" fill="var(--surface-accent)" />
                <path d="M11 32V16a2 2 0 0 1 2-2h8l4 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2Z M11 22h26"
                  stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
              </svg>
              <div class="directory-feedback__message">
                {{ directory_feedback_message }}
              </div>

              <!-- 仅当目录确实为空时显示文件上传入口 -->
              <button
                v-if="directory_feedback_tone === 'directory-feedback--empty'"
                type="button"
                class="disk-dialog-button disk-dialog-button--accent directory-empty-upload"
                :aria-label="t('fileDisk.emptyDirectoryUploadAction')"
                :title="t('fileDisk.emptyDirectoryUploadAction')"
                @click="openUploadDialog('File')"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
                  <path d="M7 9l5 -5l5 5" />
                  <path d="M12 4l0 12" />
                </svg>

                <span>
                  {{ t('fileDisk.emptyDirectoryUploadAction') }}
                </span>
              </button>

              <div
                v-if="directory_feedback_detail"
                class="directory-feedback__detail"
              >
                {{ directory_feedback_detail }}
              </div>
            </div>

            <template v-else>
              <div class="table-header entry-row entry-row--header">
                <button
                  v-for="column in desktop_sort_columns"
                  :key="column.key"
                  type="button"
                  class="entry-sort-button"
                  :class="[column.modifier, { 'is-active': !!column.direction }]"
                  :aria-label="column.title"
                  :title="column.title"
                  @click="toggleSort(column.key)"
                >
                  <span class="entry-sort-button__label">{{ column.label }}</span>
                  <span class="entry-sort-button__indicator" :class="`is-${column.direction || 'none'}`" aria-hidden="true">
                    <svg v-if="column.direction === sort_directions.ASC" xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                      <path fill-rule="evenodd" d="M8 12a.5.5 0 0 1-.5-.5V4.707L5.354 6.854a.5.5 0 1 1-.708-.708l3-3a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 4.707V11.5A.5.5 0 0 1 8 12"/>
                    </svg>
                    <svg v-else-if="column.direction === sort_directions.DESC" xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                      <path fill-rule="evenodd" d="M8 4a.5.5 0 0 1 .5.5v6.793l2.146-2.147a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 1 1 .708-.708L7.5 11.293V4.5A.5.5 0 0 1 8 4"/>
                    </svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                      <path fill-rule="evenodd" d="M8 2.5a.5.5 0 0 1 .5.5v8.293l2.146-2.147a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 1 1 .708-.708L7.5 11.293V3a.5.5 0 0 1 .5-.5"/>
                      <path fill-rule="evenodd" d="M8 13.5a.5.5 0 0 1-.5-.5V4.707L5.354 6.854a.5.5 0 1 1-.708-.708l3-3a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 4.707V13a.5.5 0 0 1-.5.5"/>
                    </svg>
                  </span>
                </button>
                <div v-if="!selecting" class="entry-actions entry-actions--header">{{ t('common.actions') }}</div>
              </div>

              <div v-for="directory in directories" :key="'directory-' + directory.id" class="entry-card entry-card--directory"
                :data-disk-item="'directory-' + directory.id" :class="{ located: locatedId === 'directory-' + directory.id }">
                <div class="entry-row">
                  <button
                    type="button"
                    class="entry-name entry-name--interactive"
                    :title="directory.name"
                    :disabled="selecting" @click="refresh(path_level, directory.id, directory.name, false)"
                  >
                    <span class="entry-icon entry-icon--directory" aria-hidden="true">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="entry-icon__svg">
                        <path d="M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2 -2v-8a2 2 0 0 0 -2 -2h-8l-2 -3h-4a2 2 0 0 0 -2 2z" />
                      </svg>
                    </span>
                    <span class="entry-name__text">{{ directory.name }}</span>
                  </button>
                  <div class="entry-meta entry-meta--created entry-meta--placeholder" aria-hidden="true">
                    <span class="entry-meta__label">{{ t('fileDisk.created') }}</span>
                    <span class="entry-meta__value">--</span>
                  </div>
                  <div class="entry-meta entry-meta--updated entry-meta--placeholder" aria-hidden="true">
                    <span class="entry-meta__label">{{ t('fileDisk.updated') }}</span>
                    <span class="entry-meta__value">--</span>
                  </div>
                  <div v-if="!selecting" class="entry-actions">
                    <button
                      type="button"
                      class="icon-action"
                      :title="t('fileDisk.renameDirectory')"
                      :aria-label="t('fileDisk.renameDirectory')"
                      @click="openRenameDialog('directory', directory.id, directory.name)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-action__svg">
                        <path d="M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1" />
                        <path d="M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415" />
                        <path d="M16 5l3 3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="icon-action icon-action--danger"
                      :title="t('fileDisk.deleteDirectory')"
                      :aria-label="t('fileDisk.deleteDirectory')"
                      @click="openDeleteDialog('directory', directory.id, directory.name)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-action__svg">
                        <path d="M4 7h16" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                        <path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" />
                        <path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <div v-for="file in files" :key="'file-' + file.id" class="entry-card entry-card--file"
                :data-disk-item="'file-' + file.id" :class="{ located: selecting ? chosen.has(file.id) : locatedId === 'file-' + file.id }">
                <div class="entry-row">
                  <button
                    type="button"
                    class="entry-name entry-name--interactive"
                    :title="file.name"
                    :aria-pressed="selecting ? chosen.has(file.id) : undefined"
                    :disabled="!!batchStatus"
                    @click="selecting ? toggleFile(file.id, $event.shiftKey) : setReadingFileInfo(file.id, file.name, file.type)"
                  >
                    <span v-if="selecting" class="batch-check" aria-hidden="true">{{ chosen.has(file.id) ? '✓' : '' }}</span>
                    <span class="entry-type-badge">{{ file.type ? file.type.toUpperCase() : 'FILE' }}</span>
                    <span class="entry-name__text">{{ file.name }}</span>
                  </button>
                  <div class="entry-meta entry-meta--created">
                    <span class="entry-meta__label">{{ t('fileDisk.created') }}</span>
                    <span class="entry-meta__value" :title="file.creation_time">{{ file.creation_time }}</span>
                  </div>
                  <div class="entry-meta entry-meta--updated">
                    <span class="entry-meta__label">{{ t('fileDisk.updated') }}</span>
                    <span class="entry-meta__value" :title="file.last_modified_time">{{ file.last_modified_time }}</span>
                  </div>
                  <div v-if="!selecting" class="entry-actions">
                    <button
                      type="button"
                      class="icon-action"
                      :title="t('fileDisk.renameFile')"
                      :aria-label="t('fileDisk.renameFile')"
                      @click="openRenameDialog('file', file.id, file.name, file.revision)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-action__svg">
                        <path d="M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1" />
                        <path d="M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415" />
                        <path d="M16 5l3 3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="icon-action icon-action--danger"
                      :title="t('fileDisk.deleteFile')"
                      :aria-label="t('fileDisk.deleteFile')"
                      :disabled="moving"
                      @click="openDeleteDialog('file', file.id, file.name, file.revision)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-action__svg">
                        <path d="M4 7h16" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                        <path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" />
                        <path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="icon-action"
                      :title="t('fileDisk.downloadFile')"
                      :aria-label="t('fileDisk.downloadFile')"
                      @click="downloadFile(file.id, file.name, file.revision)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-action__svg">
                        <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
                        <path d="M7 11l5 5l5 -5" />
                        <path d="M12 4l0 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
    </div>
    <Teleport v-if="is_logined" to="body">
      <Transition name="disk-modal-pop" @after-leave="releaseDiskModalBodyLockIfIdle">
        <FileLibrary v-if="libraryMode" :key="libraryMode" :mode="libraryMode"
          @close="libraryMode = ''" @located="showLocated" @refresh="refreshCurrentDirectory" />
      </Transition>
      <Transition name="disk-modal-pop" @after-leave="handleUploadDialogAfterLeave">
        <div
          v-if="upload_dialog_visible"
          class="disk-modal"
        >
          <div class="disk-modal__backdrop" aria-hidden="true"></div>
          <div
            class="disk-modal__panel upload-dialog"
            role="dialog"
            aria-modal="true"
            v-modal-focus
            tabindex="-1"
            @keydown.esc.stop="!$event.isComposing && closeUploadDialog()"
            :aria-label="upload_dialog_title"
            @click.stop
          >
            <div class="disk-modal__header upload-dialog__header">
              <h2 class="disk-modal__title">{{ upload_dialog_title }}</h2>
              <button
                type="button"
                class="disk-modal__close"
                :aria-label="t('common.close')"
                :disabled="isUploading"
                @click="closeUploadDialog"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <div class="disk-modal__body upload-dialog__body">
              <div class="upload-dialog__shell">
                <div
                  class="upload-switcher"
                  role="group"
                  :class="{ 'is-interacting': dragPosition !== null }"
                  :aria-label="t('fileDisk.uploadSwitcherLabel')"
                  @pointerdown="startSwitch"
                  @pointermove="moveSwitch"
                  @pointerup="finishSwitch"
                  @pointercancel="cancelSwitch"
                  @lostpointercapture="cancelSwitch"
                  @keydown="switchKey"
                  @contextmenu.prevent
                >
                  <span
                    class="upload-switcher__thumb"
                    :style="{ '--switch-position': switchPosition }"
                    aria-hidden="true"
                  ></span>

                  <button
                    v-for="(option, index) in selection_options"
                    :key="option.value"
                    type="button"
                    class="upload-switcher__option"
                    :class="{ 'is-active': index === (switchPosition >= 0.5 ? 1 : 0) }"
                    :aria-pressed="selection_value === option.value"
                    :disabled="isUploading || creating"
                    @click="!$event.detail && chooseSwitch($event.currentTarget.parentElement, index)"
                  >
                    {{ option.label }}
                  </button>
                </div>

                <div class="disk-simple-card disk-simple-card--upload" v-if="selection_value === 'Dir'">
                  <el-input
                    id="disk-create-directory-input"
                    v-model="new_dir_name"
                    class="upload-dialog__input"
                    maxlength="255"
                    :aria-label="t('fileDisk.dirName')"
                    :placeholder="t('fileDisk.dirName')"
                    :disabled="creating"
                    :aria-invalid="Boolean(directoryNameError)"
                    :aria-describedby="directoryNameError ? 'directory-name-error' : undefined"
                    @keydown.enter="handleCreateEnter"
                  />
                  <p v-if="directoryNameError" id="directory-name-error" role="alert" class="disk-simple-card__error">{{ directoryNameError }}</p>

                  <div class="upload-actions">
                    <button
                      type="button"
                      class="disk-dialog-button disk-dialog-button--accent upload-dialog-button notes-submit"
                      :aria-busy="creating"
                      :disabled="!new_dir_name.trim() || !!directoryNameError || creating || !paths[path_level]"
                      @click="submitCreateDirectory"
                    >
                      {{ t('common.create') }}
                      <span v-if="createHint" class="notes-busy-line" aria-hidden="true"></span>
                    </button>
                  </div>
                </div>

                <div class="disk-simple-card disk-simple-card--upload" v-if="selection_value === 'File'">
                  <el-upload
                    class="upload-demo--simple"
                    drag
                    multiple
                    :auto-upload="false"
                    :show-file-list="true"
                    :file-list="elFileList"
                    :disabled="isUploading"
                    :on-change="handleChange"
                    :on-remove="handleRemove"
                  >
                    <el-icon class="el-icon--upload">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path
                          stroke="none"
                          d="M0 0h24v24H0z"
                          fill="none"
                        />
                        <path
                          d="M7 18a4.6 4.4 0 0 1 0 -9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1"
                        />
                        <path
                          d="M9 15l3 -3l3 3"
                        />
                        <path
                          d="M12 12l0 9"
                        />
                      </svg>
                    </el-icon>
                    <div class="el-upload__text">
                      {{ t('fileDisk.uploadPrompt') }}
                    </div>

                    <template #tip>
                      <div
                        class="upload-status"
                        role="status"
                        aria-live="polite"
                        aria-atomic="true"
                      >
                        <span
                          v-if="!is_upload_idle"
                          class="upload-status__name"
                          :title="current_upload_target"
                        >
                          {{ current_upload_target }}
                        </span>

                        <span class="upload-status__stage">
                          {{ upload_status_text }}
                        </span>
                      </div>
                    </template>
                  </el-upload>

                  <!-- 总进度条回到文件列表之后、操作按钮之前，
                       沿用原有 show_upload_progress 生命周期：上传开始后出现，
                       上传结束后保留最终进度，直到弹窗关闭或清空选择才重置。 -->
                  <div class="upload-progress" v-if="show_upload_progress">
                    <el-progress :percentage="percentage" />
                  </div>

                  <div class="upload-actions">
                    <button
                      type="button"
                      class="disk-dialog-button upload-clear-button"
                      :disabled="isUploading"
                      @click="clearSelectedFiles"
                    >
                      {{ t('fileDisk.clearSelectedFiles') }}
                    </button>
                    <button
                      type="button"
                      class="disk-dialog-button disk-dialog-button--accent upload-dialog-button"
                      :aria-busy="isUploading"
                      :disabled="elFileList.length === 0 || isUploading"
                      @click="uploadAll()"
                    >
                      {{ t('common.upload') }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="disk-modal-pop" @after-leave="handleRenameDialogAfterLeave">
        <div
          v-if="rename_dialog_visible"
          class="disk-modal"
          @pointerdown.self="handleRenameBackdropPointerDown"
          @pointerup.self="handleRenameBackdropPointerUp"
          @pointercancel="resetRenameBackdropPointer"
        >
          <div class="disk-modal__backdrop" aria-hidden="true"></div>
          <div
            class="disk-modal__panel disk-action-dialog disk-action-dialog--rename"
            role="dialog"
            aria-modal="true"
            v-modal-focus
            tabindex="-1"
            @keydown.esc.stop="!$event.isComposing && cancelRenameDialog()"
            :aria-label="rename_dialog_title"
            @pointerdown="resetRenameBackdropPointer"
            @pointerup="resetRenameBackdropPointer"
            @pointercancel="resetRenameBackdropPointer"
            @click.stop
          >
            <div class="disk-modal__body disk-action-dialog__body">
              <div class="disk-simple-card">
                <div class="disk-simple-card__header">
                  <div class="disk-simple-card__icon" :class="`disk-simple-card__icon--${rename_dialog_type}`" aria-hidden="true">
                    <svg v-if="rename_dialog_type === 'directory'" xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M9.828 3h3.982a2 2 0 0 1 1.992 2.181l-.637 7A2 2 0 0 1 13.174 14H2.825a2 2 0 0 1-1.991-1.819l-.637-7a2 2 0 0 1 .342-1.31L.5 3a2 2 0 0 1 2-2h3.672a2 2 0 0 1 1.414.586l.828.828A2 2 0 0 0 9.828 3m-8.322.12q.322-.119.684-.12h5.396l-.707-.707A1 1 0 0 0 6.172 2H2.5a1 1 0 0 0-1 .981z"/>
                    </svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5z"/>
                      <path d="M9.5 0v3A1.5 1.5 0 0 0 11 4.5h3z"/>
                      <path d="M11.854 7.146a.5.5 0 0 1 0 .708L9.707 10l2.147 2.146a.5.5 0 0 1-.708.708L9 10.707l-2.146 2.147a.5.5 0 1 1-.708-.708L8.293 10 6.146 7.854a.5.5 0 1 1 .708-.708L9 9.293l2.146-2.147a.5.5 0 0 1 .708 0"/>
                    </svg>
                  </div>
                  <h3 class="disk-simple-card__title">{{ rename_dialog_title }}</h3>
                </div>

                <div class="disk-simple-card__meta" :title="rename_original_name">
                  {{ t('fileDisk.renameCurrentName') }}: {{ rename_original_name }}
                </div>

                <el-input
                  id="disk-rename-input"
                  ref="rename_input_ref"
                  v-model="rename_draft"
                  maxlength="255"
                  class="disk-action-input"
                  :aria-label="t('fileDisk.renameNewName')"
                  :placeholder="t('fileDisk.renameNewName')"
                  :aria-invalid="Boolean(rename_validation_message)"
                  :aria-describedby="rename_validation_message ? 'rename-error' : undefined"
                  @keydown.enter="handleRenameEnter"
                />
                <p v-if="rename_validation_message" id="rename-error" role="alert" class="disk-simple-card__error">{{ rename_validation_message }}</p>
              </div>
            </div>

            <div class="disk-modal__footer disk-action-dialog__footer">
              <div class="disk-action-footer">
                <button type="button" class="disk-dialog-button disk-dialog-button--ghost" @click="cancelRenameDialog">
                  {{ t('common.cancel') }}
                </button>
                <button type="button" class="disk-dialog-button disk-dialog-button--accent" @click="confirmRenameDialog">
                  {{ t('common.confirm') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="disk-modal-pop" @after-leave="handleDeleteDialogAfterLeave">
        <div
          v-if="delete_dialog_visible"
          class="disk-modal"
          @pointerdown.self="handleDeleteBackdropPointerDown"
          @pointerup.self="handleDeleteBackdropPointerUp"
          @pointercancel="resetDeleteBackdropPointer"
        >
          <div class="disk-modal__backdrop" aria-hidden="true"></div>
          <div
            class="disk-modal__panel disk-action-dialog disk-action-dialog--delete"
            role="dialog"
            aria-modal="true"
            v-modal-focus
            tabindex="-1"
            @keydown.esc.stop="closeDeleteDialog"
            :aria-label="delete_dialog_title"
            @pointerdown="resetDeleteBackdropPointer"
            @pointerup="resetDeleteBackdropPointer"
            @pointercancel="resetDeleteBackdropPointer"
            @click.stop
          >
            <div class="disk-modal__body disk-action-dialog__body">
              <div class="disk-simple-card">
                <div class="disk-simple-card__header">
                  <div class="disk-simple-card__icon disk-simple-card__icon--danger" aria-hidden="true">
                    <svg v-if="delete_dialog_type === 'directory'" xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M.54 3.87.5 3a2 2 0 0 1 2-2h3.672a2 2 0 0 1 1.414.586l.828.828A2 2 0 0 0 9.828 3h3.982a2 2 0 0 1 1.992 2.181L15.546 8H14.54l.265-2.91A1 1 0 0 0 13.81 4H2.19a1 1 0 0 0-.996 1.09l.637 7a1 1 0 0 0 .995.91H9v1H2.826a2 2 0 0 1-1.991-1.819l-.637-7a2 2 0 0 1 .342-1.31zm6.339-1.577A1 1 0 0 0 6.172 2H2.5a1 1 0 0 0-1 .981l.006.139q.323-.119.684-.12h5.396z"/>
                      <path d="M11.854 10.146a.5.5 0 0 0-.707.708L12.293 12l-1.146 1.146a.5.5 0 0 0 .707.708L13 12.707l1.146 1.147a.5.5 0 0 0 .708-.708L13.707 12l1.147-1.146a.5.5 0 0 0-.707-.708L13 11.293z"/>
                    </svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M6.854 7.146a.5.5 0 1 0-.708.708L7.293 9l-1.147 1.146a.5.5 0 0 0 .708.708L8 9.707l1.146 1.147a.5.5 0 0 0 .708-.708L8.707 9l1.147-1.146a.5.5 0 0 0-.708-.708L8 8.293z"/>
                      <path d="M14 14V4.5L9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2M9.5 3A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z"/>
                    </svg>
                  </div>
                  <h3 class="disk-simple-card__title">{{ delete_dialog_title }}</h3>
                </div>

                <div class="disk-simple-card__meta disk-simple-card__meta--danger" :title="delete_target_name">
                  {{ t('fileDisk.deleteTargetName') }}: {{ delete_target_name }}
                </div>

                <p class="disk-simple-card__hint disk-simple-card__hint--danger">{{ t(delete_dialog_type !== 'directory' ? 'fileDisk.deleteFilePrompt' : 'fileDisk.deleteDialogWarning') }}</p>
              </div>
            </div>

            <div class="disk-modal__footer disk-action-dialog__footer">
              <div class="disk-action-footer">
                <button type="button" class="disk-dialog-button disk-dialog-button--ghost-danger" @click="closeDeleteDialog">
                  {{ t('common.cancel') }}
                </button>
                <button type="button" class="disk-dialog-button disk-dialog-button--danger" @click="confirmDeleteDialog">
                  {{ t(delete_dialog_type !== 'directory' ? 'fileDisk.deleteFile' : 'fileDisk.confirmDelete') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
    <LoginReminder v-else />
</template>

<script>
import { useBusyHint } from '@/utils/motion';
import FileLibrary from './FileLibrary.vue';
import modalFocus from '@/utils/modalFocus';
import LoginReminder from '@/components/account/LoginReminder.vue';
import { computed, nextTick, ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'vuex';
import $ from 'jquery';
import ElMessage from '@/utils/message';
import { BASE_URL } from "@/config"
import { getCurrentLanguage, getHttpErrorMessage } from '@/utils/http';

export default {
  name: "FileDisk",
  directives: { modalFocus },
  components: {
    LoginReminder, FileLibrary,
  },
  setup(){
    const store = useStore();
    const { t } = useI18n();
    let is_logined = computed(() => store.state.user.is_logined);
    let path_level = computed(() => store.state.file.path_level);
    let paths = computed(() => store.state.file.paths);
    const breadcrumbs = ref(null);
    watch([paths, breadcrumbs], () => {
      const nav = breadcrumbs.value;
      if (nav) nav.scrollLeft = nav.scrollWidth;
    }, { flush: 'post' });
    const raw_directories = shallowRef([]);
    const raw_files = shallowRef([]);
    const directories = shallowRef([]);
    const files = shallowRef([]);
    const SORT_KEYS = Object.freeze({
      NAME: 'name',
      CREATED: 'creation_time',
      UPDATED: 'last_modified_time',
    });
    const SORT_DIRECTIONS = Object.freeze({
      ASC: 'asc',
      DESC: 'desc',
    });
    const directory_sort_direction = ref(SORT_DIRECTIONS.ASC);
    const file_sort_key = ref(SORT_KEYS.NAME);
    const file_sort_direction = ref(SORT_DIRECTIONS.ASC);
    const mobile_sort_visible = ref(false);
    let cached_name_collator = null;
    let cached_name_collator_locale = '';
    const DIRECTORY_VIEW_STATES = Object.freeze({
      LOADING: 'loading',
      READY: 'ready',
      EMPTY: 'empty',
      ERROR: 'error',
    });
    const directory_view_state = ref(DIRECTORY_VIEW_STATES.LOADING);
    const directoryLoading = computed(() => is_logined.value && directory_view_state.value === DIRECTORY_VIEW_STATES.LOADING);
    const directoryHint = useBusyHint(directoryLoading);
    const creating = ref(false);
    const createHint = useBusyHint(creating);
    const directory_status_detail = ref('');
    let active_directory_request = null;
    const show_directory_feedback = computed(() => directory_view_state.value !== DIRECTORY_VIEW_STATES.READY);
    const can_go_parent_directory = computed(() => (
      path_level.value > 0 && directory_view_state.value !== DIRECTORY_VIEW_STATES.LOADING
    ));
    const directory_feedback_message = computed(() => {
      if (directory_view_state.value === DIRECTORY_VIEW_STATES.LOADING) return t('fileDisk.directoryLoading');
      if (directory_view_state.value === DIRECTORY_VIEW_STATES.ERROR) return t('fileDisk.directoryLoadFailed');
      if (directory_view_state.value === DIRECTORY_VIEW_STATES.EMPTY) return t('fileDisk.directoryEmpty');
      return '';
    });
    const directory_feedback_detail = computed(() => (
      directory_view_state.value === DIRECTORY_VIEW_STATES.ERROR
        ? directory_status_detail.value
        : ''
    ));
    const directory_feedback_tone = computed(() => {
      if (directory_view_state.value === DIRECTORY_VIEW_STATES.ERROR) return 'directory-feedback--error';
      return 'directory-feedback--empty';
    });
    const libraryMode = ref('');
    const locatedId = ref(null);
    let highlightTimer;
    const has_active_disk_modal = computed(() => (
      is_logined.value && (
        libraryMode.value !== '' ||
        upload_dialog_visible.value ||
        rename_dialog_visible.value ||
        delete_dialog_visible.value
      )
    ));
    const setDiskModalBodyLock = (locked) => {
      if (typeof document === 'undefined') return;
      document.body.classList.toggle('disk-modal-open', locked);
    };
    const releaseDiskModalBodyLockIfIdle = () => {
      if (has_active_disk_modal.value) return;
      setDiskModalBodyLock(false);
    };
    const createBackdropPointerGuard = (pointer_id_ref, on_confirm) => {
      const clearBackdropPointer = () => {
        pointer_id_ref.value = null;
      };

      const handleBackdropPointerDown = (event) => {
        pointer_id_ref.value = event.pointerId;
      };

      const handleBackdropPointerUp = (event) => {
        const shouldConfirm = pointer_id_ref.value === event.pointerId;
        clearBackdropPointer();

        if (shouldConfirm) {
          on_confirm();
        }
      };

      const resetBackdropPointer = (event) => {
        if (
          event &&
          pointer_id_ref.value !== null &&
          pointer_id_ref.value !== event.pointerId
        ) {
          return;
        }

        clearBackdropPointer();
      };

      return {
        clearBackdropPointer,
        handleBackdropPointerDown,
        handleBackdropPointerUp,
        resetBackdropPointer,
      };
    };

    let new_dir_name = ref('');
    // 总进度条自己的可见性：与上面常驻的当前文件区域完全独立。
    let show_upload_progress = ref(false);
    const isUploading = ref(false);
    // 传输阶段：transfer = OSS 分片传输中，finalizing = /api/file/insert/ 登记中，
    // idle = 当前没有上传任务。Web 端不提供暂停/恢复，阶段用于说明当前文件面板显示什么。
    const UPLOAD_STAGES = Object.freeze({
      IDLE: 'idle',
      TRANSFER: 'transfer',
      FINALIZING: 'finalizing',
    });
    const upload_stage = ref(UPLOAD_STAGES.IDLE);
    const active_upload_file_name = ref('');
    // 状态行常驻：空闲时左侧文件名区域留空，只在右侧状态位显示一次 IDLE。
    const is_upload_idle = computed(() => upload_stage.value === UPLOAD_STAGES.IDLE);
    const current_upload_target = computed(() => (
      active_upload_file_name.value || t('fileDisk.uploadStageTransferring')
    ));
    const upload_status_text = computed(() => {
      if (upload_stage.value === UPLOAD_STAGES.TRANSFER) return t('fileDisk.uploadStageTransferring');
      if (upload_stage.value === UPLOAD_STAGES.FINALIZING) return t('fileDisk.uploadStageFinalizing');
      return t('fileDisk.uploadStageIdle');
    });
    let upload_dialog_visible = ref(false);
    const rename_input_ref = ref(null);
    const rename_dialog_visible = ref(false);
    const rename_dialog_type = ref('directory');
    const rename_target_id = ref(null);
    const rename_original_name = ref('');
    const rename_draft = ref('');
    const rename_validation_message = ref('');
    const rename_backdrop_pointer_id = ref(null);
    const delete_dialog_visible = ref(false);
    const delete_dialog_type = ref('directory');
    const delete_target_id = ref(null);
    const delete_target_name = ref('');
    const delete_backdrop_pointer_id = ref(null);

    const selection_value = ref('Dir');
    const selection_options = computed(() => [
      { label: t('fileDisk.uploadTypeDirectory'), value: 'Dir' },
      { label: t('fileDisk.uploadTypeFile'), value: 'File' },
    ]);
    // 弹窗标题跟随已提交的 Folder / File 卡片切换。
    const upload_dialog_title = computed(() => (
      selection_value.value === 'Dir'
        ? t('fileDisk.uploadDialogCreateTitle')
        : t('fileDisk.uploadDialogUploadTitle')
    ));
    // Only commit a panel change on release. The thumb can move without unmounting either form.
    const dragPosition = ref(null);
    const switchPosition = computed(() => dragPosition.value ?? (selection_value.value === 'File' ? 1 : 0));
    let drag = null;

    const chooseSwitch = (track, index) => {
      if (isUploading.value || creating.value || drag) return;
      selection_value.value = selection_options.value[index].value;
      track.querySelectorAll('button')[index]?.focus({ preventScroll: true });
    };

    const cancelSwitch = event => {
      if (!drag || (event?.pointerId != null && event.pointerId !== drag.id)) return;
      const { track, id } = drag;
      drag = null;
      dragPosition.value = null;
      if (track.hasPointerCapture(id)) track.releasePointerCapture(id);
    };

    const startSwitch = event => {
      if (drag || isUploading.value || creating.value || !event.isPrimary || event.button !== 0) return;
      const track = event.currentTarget;
      const [left, right] = track.querySelectorAll('button');
      const first = left.getBoundingClientRect();
      const last = right.getBoundingClientRect();
      const travel = last.left - first.left;
      if (!travel) return;
      const hit = event.clientX >= (first.right + last.left) / 2 ? 1 : 0;
      track.setPointerCapture(event.pointerId);
      event.preventDefault();
      drag = {
        track, id: event.pointerId, x: event.clientX, y: event.clientY, hit, travel,
        lastX: event.clientX, time: event.timeStamp, speed: 0,
      };
    };

    const moveSwitch = event => {
      if (event.pointerId !== drag?.id) return;
      const dx = event.clientX - drag.x;
      if (dragPosition.value === null) {
        const dy = Math.abs(event.clientY - drag.y);
        if (dy > 7 && dy > Math.abs(dx)) return cancelSwitch(event);
        if (Math.abs(dx) < 4) return;
      }
      const dt = event.timeStamp - drag.time;
      if (event.clientX !== drag.lastX && dt > 0) {
        drag.speed = (event.clientX - drag.lastX) / dt;
        drag.lastX = event.clientX;
        drag.time = event.timeStamp;
      }
      const raw = drag.hit + dx / drag.travel;
      const stop = Math.max(0, Math.min(1, raw));
      // Saturating resistance at the ends keeps the thumb inside the padded track.
      dragPosition.value = stop + 3 * Math.tanh((raw - stop) * drag.travel / 12) / drag.travel;
    };

    const finishSwitch = event => {
      if (event.pointerId !== drag?.id) return;
      moveSwitch(event);
      if (!drag) return;
      const { hit, track, travel, speed, time } = drag;
      const lead = event.timeStamp - time < 80 ? Math.max(-0.26, Math.min(0.26, speed * 70 / travel)) : 0;
      const target = dragPosition.value === null ? hit : Number(dragPosition.value + lead >= 0.5);
      cancelSwitch();
      chooseSwitch(track, target);
    };

    const switchKey = event => {
      if (drag && event.key === 'Escape') {
        event.stopPropagation();
        return cancelSwitch();
      }
      const index = { ArrowLeft: 0, ArrowRight: 1, Home: 0, End: 1 }[event.key];
      if (index == null || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      chooseSwitch(event.currentTarget, index);
    };

    const rename_dialog_title = computed(() => (
      rename_dialog_type.value === 'directory'
        ? t('fileDisk.changeDirectoryTitle')
        : t('fileDisk.changeFileTitle')
    ));
    const delete_dialog_title = computed(() => (
      delete_dialog_type.value === 'directory'
        ? t('fileDisk.deleteDirectory')
        : t('fileDisk.deleteFile')
    ));
    const displayPathName = (name) => {
      return name === 'root' ? t('fileDisk.root') : name;
    }

    const getNameCollator = () => {
      const locale = getCurrentLanguage();
      if (!cached_name_collator || cached_name_collator_locale !== locale) {
        cached_name_collator = new Intl.Collator(locale, {
          numeric: true,
          sensitivity: 'base',
        });
        cached_name_collator_locale = locale;
      }
      return cached_name_collator;
    }

    const compareNumbers = (left, right) => {
      if (left === right) return 0;
      return left < right ? -1 : 1;
    }

    const compareIdentifiers = (left, right) => {
      const left_number = Number(left);
      const right_number = Number(right);
      if (Number.isFinite(left_number) && Number.isFinite(right_number)) {
        return compareNumbers(left_number, right_number);
      }
      return getNameCollator().compare(String(left ?? ''), String(right ?? ''));
    }

    const getDirectionalResult = (value, direction) => (
      direction === SORT_DIRECTIONS.DESC ? value * -1 : value
    )

    const normalizeTimestamp = (value) => {
      if (typeof value === 'number' && Number.isFinite(value)) return value;
      if (value instanceof Date) {
        const timestamp = value.getTime();
        return Number.isFinite(timestamp) ? timestamp : Number.NEGATIVE_INFINITY;
      }
      if (typeof value !== 'string') return Number.NEGATIVE_INFINITY;

      const trimmedValue = value.trim();
      if (!trimmedValue) return Number.NEGATIVE_INFINITY;

      const normalizedValue = trimmedValue.includes('T')
        ? trimmedValue
        : trimmedValue.replace(' ', 'T');
      const parsedTimestamp = Date.parse(normalizedValue);
      if (Number.isFinite(parsedTimestamp)) return parsedTimestamp;

      const fallbackTimestamp = Date.parse(trimmedValue.replace(/-/g, '/'));
      return Number.isFinite(fallbackTimestamp) ? fallbackTimestamp : Number.NEGATIVE_INFINITY;
    }

    const sortEntriesByName = (entries, direction) => {
      const compare = getNameCollator().compare;
      return [...entries].sort((left, right) =>
        getDirectionalResult(compare(left.name, right.name), direction) || compareIdentifiers(left.id, right.id)
      );
    };

    const sortFilesByTime = (entries, key, direction) => {
      const compare = getNameCollator().compare;
      return entries.map(entry => ({ entry, timestamp: normalizeTimestamp(entry[key]) }))
        .sort((left, right) =>
          getDirectionalResult(compareNumbers(left.timestamp, right.timestamp), direction)
          || compare(left.entry.name, right.entry.name)
          || compareIdentifiers(left.entry.id, right.entry.id)
        )
        .map(({ entry }) => entry);
    };

    const applyCurrentSort = () => {
      directories.value = sortEntriesByName(raw_directories.value, directory_sort_direction.value);
      files.value = file_sort_key.value === SORT_KEYS.NAME
        ? sortEntriesByName(raw_files.value, file_sort_direction.value)
        : sortFilesByTime(raw_files.value, file_sort_key.value, file_sort_direction.value);
    }

    const resetSortState = () => {
      directory_sort_direction.value = SORT_DIRECTIONS.ASC;
      file_sort_key.value = SORT_KEYS.NAME;
      file_sort_direction.value = SORT_DIRECTIONS.ASC;
    }

    const setSortState = (key, direction) => {
      if (key === SORT_KEYS.NAME) {
        directory_sort_direction.value = direction;
      }
      file_sort_key.value = key;
      file_sort_direction.value = direction;
      applyCurrentSort();
    }

    const is_default_sort = computed(() => (
      directory_sort_direction.value === SORT_DIRECTIONS.ASC &&
      file_sort_key.value === SORT_KEYS.NAME &&
      file_sort_direction.value === SORT_DIRECTIONS.ASC
    ));

    const getSortDirection = (key) => file_sort_key.value === key ? file_sort_direction.value : null;

    const getSortDirectionLabel = (direction) => (
      direction === SORT_DIRECTIONS.DESC
        ? t('fileDisk.sortDescending')
        : t('fileDisk.sortAscending')
    )

    const desktop_sort_columns = computed(() => [
      { key: SORT_KEYS.NAME, label: t('common.name'), modifier: 'entry-sort-button--name' },
      { key: SORT_KEYS.CREATED, label: t('fileDisk.creationTime'), modifier: 'entry-sort-button--meta' },
      { key: SORT_KEYS.UPDATED, label: t('fileDisk.lastModified'), modifier: 'entry-sort-button--meta' },
    ].map(column => {
      const direction = getSortDirection(column.key);
      const title = direction
        ? t('fileDisk.sortByColumnWithDirection', { label: column.label, direction: getSortDirectionLabel(direction) })
        : t('fileDisk.sortByColumn', { label: column.label });
      return { ...column, direction, title };
    }));

    const mobile_sort_options = computed(() => ([
      {
        id: 'name-asc',
        key: SORT_KEYS.NAME,
        direction: SORT_DIRECTIONS.ASC,
        label: t('fileDisk.sortNameAscending'),
      },
      {
        id: 'name-desc',
        key: SORT_KEYS.NAME,
        direction: SORT_DIRECTIONS.DESC,
        label: t('fileDisk.sortNameDescending'),
      },
      {
        id: 'created-desc',
        key: SORT_KEYS.CREATED,
        direction: SORT_DIRECTIONS.DESC,
        label: t('fileDisk.sortCreationNewest'),
      },
      {
        id: 'created-asc',
        key: SORT_KEYS.CREATED,
        direction: SORT_DIRECTIONS.ASC,
        label: t('fileDisk.sortCreationOldest'),
      },
      {
        id: 'updated-desc',
        key: SORT_KEYS.UPDATED,
        direction: SORT_DIRECTIONS.DESC,
        label: t('fileDisk.sortModifiedNewest'),
      },
      {
        id: 'updated-asc',
        key: SORT_KEYS.UPDATED,
        direction: SORT_DIRECTIONS.ASC,
        label: t('fileDisk.sortModifiedOldest'),
      },
    ]));

    const isMobileSortOptionActive = (option) => (
      file_sort_key.value === option.key &&
      file_sort_direction.value === option.direction &&
      (option.key !== SORT_KEYS.NAME || directory_sort_direction.value === option.direction)
    )

    const mobile_current_sort_label = computed(() => (
      mobile_sort_options.value.find((option) => isMobileSortOptionActive(option))?.label
      ?? t('fileDisk.sortNameAscending')
    ));

    const mobile_sort_trigger_label = computed(() => (
      t('fileDisk.openSortOptionsWithCurrent', { label: mobile_current_sort_label.value })
    ));

    const openMobileSortSheet = () => {
      mobile_sort_visible.value = true;
    }

    const applyMobileSortOption = (option) => {
      setSortState(option.key, option.direction);
      mobile_sort_visible.value = false;
    }

    const toggleSort = (key) => {
      const nextDirection = getSortDirection(key) === SORT_DIRECTIONS.ASC
        ? SORT_DIRECTIONS.DESC
        : SORT_DIRECTIONS.ASC;
      setSortState(key, nextDirection);
    }

    const showHttpError = (resp) => {
      ElMessage.error(getHttpErrorMessage(t, resp?.status))
    }

    const getCurrentPath = () => paths.value[path_level.value] ?? null;
    const createRootPathsInfo = (root_id) => ({
      path_level: 0,
      paths: [{
        level: 0,
        id: Number(root_id),
        name: 'root',
      }],
    });
    const applyPathsInfo = (nextPathsInfo) => {
      const currentPathLevel = store.state.file.path_level;
      const currentPaths = store.state.file.paths;
      const nextPaths = nextPathsInfo?.paths ?? [];
      const isSamePath = (
        currentPathLevel === nextPathsInfo?.path_level &&
        currentPaths.length === nextPaths.length &&
        currentPaths.every((path, index) => {
          const nextPath = nextPaths[index];
          return (
            nextPath &&
            path.level === nextPath.level &&
            Number(path.id) === Number(nextPath.id) &&
            path.name === nextPath.name
          );
        })
      );

      if (isSamePath) return;
      store.dispatch("refreshPathsInfo", nextPathsInfo);
    }

    const abortActiveDirectoryRequest = () => {
      if (active_directory_request && active_directory_request.readyState !== 4) {
        active_directory_request.abort();
      }
      active_directory_request = null;
    }

    const beginDirectoryRequest = () => {
      abortActiveDirectoryRequest();
      raw_directories.value = [];
      raw_files.value = [];
      directories.value = [];
      files.value = [];
      directory_view_state.value = DIRECTORY_VIEW_STATES.LOADING;
      directory_status_detail.value = '';
    }

    const resolveDirectoryRequest = (nextDirectories = [], nextFiles = []) => {
      const safeDirectories = Array.isArray(nextDirectories) ? nextDirectories : [];
      const safeFiles = Array.isArray(nextFiles) ? nextFiles : [];

      raw_directories.value = safeDirectories;
      raw_files.value = safeFiles;
      applyCurrentSort();
      directory_status_detail.value = '';
      directory_view_state.value = safeDirectories.length > 0 || safeFiles.length > 0
        ? DIRECTORY_VIEW_STATES.READY
        : DIRECTORY_VIEW_STATES.EMPTY;
    }

    const rejectDirectoryRequest = (detail = '') => {
      raw_directories.value = [];
      raw_files.value = [];
      directories.value = [];
      files.value = [];
      directory_view_state.value = DIRECTORY_VIEW_STATES.ERROR;
      directory_status_detail.value = detail;
    }

    const handleDirectoryHttpError = (resp, textStatus) => {
      if (textStatus === 'abort') return;

      active_directory_request = null;
      const message = getHttpErrorMessage(t, resp?.status);
      rejectDirectoryRequest(message);
    }

    const handleDirectoryBusinessError = (resp) => {
      const message = resp?.error_message || t('common.unknownError');
      rejectDirectoryRequest(message);
    }

    const loadDirectory = ({ url, data, onSuccess, resetSort = false }) => {
      if (resetSort) {
        resetSortState();
      }
      beginDirectoryRequest();
      active_directory_request = $.ajax({
        url,
        type: "POST",
        data,
        success(resp){
          active_directory_request = null;

          if(resp.error_message !== 'success'){
            handleDirectoryBusinessError(resp);
            return;
          }

          syncBreadcrumbs(resp);
          resolveDirectoryRequest(resp.directories, resp.files);
          onSuccess?.(resp);
        },
        error(resp, textStatus){
          handleDirectoryHttpError(resp, textStatus);
        }
      })
    }

    const resetUploadProgressState = () => {
      percentage.value = 0;
      upload_stage.value = UPLOAD_STAGES.IDLE;
      active_upload_file_name.value = '';
    }
    const resetUploadDialogState = () => {
      new_dir_name.value = '';
      selection_value.value = 'Dir';
      fileList.value = [];
      elFileList.value = [];
      show_upload_progress.value = false;
      resetUploadProgressState();
    }
    const handleUploadDialogAfterLeave = () => {
      if (upload_dialog_visible.value) return;
      resetUploadDialogState();
      releaseDiskModalBodyLockIfIdle();
    }

    const openUploadDialog = (initialSelection = 'Dir') => {
      // 防止弹窗已经打开或上传正在进行时重复打开。
      if (upload_dialog_visible.value || isUploading.value) {
        return;
      }

      // 根据入口决定初始模式。
      // 只有明确指定 File 才进入文件上传模式。
      selection_value.value = initialSelection === 'File'
        ? 'File'
        : 'Dir';

      upload_dialog_visible.value = true;
    }

    const closeUploadDialog = () => {
      if (isUploading.value) {
        return;
      }
      upload_dialog_visible.value = false;
    }

    const validateName = (type, input) => {
      const value = input.trim();
      if (!value) return t('fileDisk.emptyText');
      if (value.length > 100) return t('fileDisk.nameTooLong');
      if (value === '.' || value === '..' || /[/\\*?]/.test(value)
        || [...value].some(c => c.charCodeAt(0) < 32 || (c.charCodeAt(0) >= 127 && c.charCodeAt(0) <= 159))) {
        return t('fileDisk.invalidName');
      }
      if (type === 'directory' && (value.toLowerCase() === 'root' || value === 'root_parent')) {
        return t('fileDisk.invalidDirectoryName');
      }
      return '';
    };
    const directoryNameError = computed(() => new_dir_name.value && validateName('directory', new_dir_name.value));

    const renameRevision = ref('');
    const openRenameDialog = (type, id, name, revision = '') => {
      renameRevision.value = revision;
      rename_dialog_type.value = type;
      rename_target_id.value = id;
      rename_original_name.value = name;
      rename_draft.value = name;
      rename_validation_message.value = '';
      rename_dialog_visible.value = true;

      // The focus directive already focuses this input on mount.
      nextTick(() => rename_input_ref.value?.select?.());
    }

    const closeRenameDialog = () => {
      clearRenameBackdropPointer();
      rename_dialog_visible.value = false;
    }

    const cancelRenameDialog = () => {
      closeRenameDialog();
    }

    const {
      clearBackdropPointer: clearRenameBackdropPointer,
      handleBackdropPointerDown: handleRenameBackdropPointerDown,
      handleBackdropPointerUp: handleRenameBackdropPointerUp,
      resetBackdropPointer: resetRenameBackdropPointer,
    } = createBackdropPointerGuard(
      rename_backdrop_pointer_id,
      cancelRenameDialog
    );

    const handleRenameDialogClosed = () => {
      rename_dialog_type.value = 'directory';
      rename_target_id.value = null;
      renameRevision.value = '';
      rename_original_name.value = '';
      rename_draft.value = '';
      rename_validation_message.value = '';
      clearRenameBackdropPointer();
    }

    const handleRenameDialogAfterLeave = () => {
      if (rename_dialog_visible.value) return;
      handleRenameDialogClosed();
      releaseDiskModalBodyLockIfIdle();
    }

    const requestModifyDirectoryName = (id, value) => {
      $.ajax({
        url: `${BASE_URL}/api/directory/modify/name/`,
        type: "POST",
        data: {
          id: id,
          name: value,
          language: getCurrentLanguage(),
        },
        success(resp){
            if(resp.error_message !== 'success'){
              ElMessage({
                message: resp.error_message,
                type: 'error',
              })
            }else{
              refreshCurrentDirectory();
              ElMessage({
                message: t('fileDisk.renamed'),
                type: 'success',
              })
            }
        },
        error: showHttpError
    })
    }

    const requestModifyFileName = (id, value, revision) => {
      $.ajax({
        url: `${BASE_URL}/api/file/modify/name/`,
        type: "POST",
        data: {
          parentId: paths.value[path_level.value].id,
          fileId: id,
          filenameNew: value,
          revision,
          language: getCurrentLanguage(),
        },
        success(resp) {
          if (resp.error_message === 'success' || resp.error_message === 'success_oss_error') {
            if (Number(store.state.reading.file_id) === Number(id)) {
              store.commit('setReadingFileName', value);
              const dot = value.lastIndexOf('.');
              const type = dot < 0 ? '' : value.slice(dot + 1).toLowerCase();
              store.commit('setReadingFileType', type.length <= 20 ? type : '');
            }
            if (resp.error_message === 'success') ElMessage.success(t('fileDisk.renamed'));
            else ElMessage.warning(resp.warning_message);
          } else {
            ElMessage.error(resp.error_message);
          }
          if (mounted) refreshCurrentDirectory();
        },
        error: showHttpError,
      });
    }

    // Opening the dialog with Enter also moves focus into this field.
    // A keyup listener would confirm on release of that very same key.
    const handleRenameEnter = (event) => {
      if (event.isComposing || event.keyCode === 229 || event.repeat) return;
      event.preventDefault();
      confirmRenameDialog();
    }

    const confirmRenameDialog = () => {
      if (!rename_dialog_visible.value) return;
      const value = rename_draft.value.trim();
      if (value === rename_original_name.value) return closeRenameDialog();
      const validationMessage = validateName(rename_dialog_type.value, value);

      if (validationMessage) {
        rename_validation_message.value = validationMessage;
        nextTick(() => rename_input_ref.value?.focus?.());
        return;
      }

      const targetType = rename_dialog_type.value;
      const targetId = rename_target_id.value;
      const revision = renameRevision.value;
      closeRenameDialog();

      if (targetType === 'directory') {
        requestModifyDirectoryName(targetId, value);
      } else {
        requestModifyFileName(targetId, value, revision);
      }
    }

    const deleteRevision = ref('');
    const openDeleteDialog = (type, id, name, revision = '') => {
      deleteRevision.value = revision;
      delete_dialog_type.value = type;
      delete_target_id.value = id;
      delete_target_name.value = name;
      clearDeleteBackdropPointer();
      delete_dialog_visible.value = true;
    }

    const closeDeleteDialog = () => {
      clearDeleteBackdropPointer();
      delete_dialog_visible.value = false;
    }

    const {
      clearBackdropPointer: clearDeleteBackdropPointer,
      handleBackdropPointerDown: handleDeleteBackdropPointerDown,
      handleBackdropPointerUp: handleDeleteBackdropPointerUp,
      resetBackdropPointer: resetDeleteBackdropPointer,
    } = createBackdropPointerGuard(delete_backdrop_pointer_id, closeDeleteDialog);

    const resetDeleteDialogState = () => {
      deleteRevision.value = '';
      delete_dialog_type.value = 'directory';
      delete_target_id.value = null;
      delete_target_name.value = '';
      clearDeleteBackdropPointer();
    }
    const handleDeleteDialogAfterLeave = () => {
      if (delete_dialog_visible.value) return;
      resetDeleteDialogState();
      releaseDiskModalBodyLockIfIdle();
    }

    const confirmDeleteDialog = () => {
      if (!delete_dialog_visible.value) return;
      const targetType = delete_dialog_type.value;
      const targetId = delete_target_id.value;
      closeDeleteDialog();

      if (targetType === 'directory') {
        submitDeleteDirectory(targetId);
      } else {
        moveToTrash(targetType === 'batch' ? selectedFiles() : [{ id: targetId, revision: deleteRevision.value }]);
      }
    }

    const handleCreateEnter = event => {
      if (event.isComposing || event.keyCode === 229 || event.repeat) return;
      event.preventDefault();
      submitCreateDirectory();
    };

    const submitCreateDirectory = () => {
      const parent = getCurrentPath();
      const draft = new_dir_name.value;
      if (creating.value || !parent || !draft.trim() || directoryNameError.value) return;
      creating.value = true;
      $.ajax({
        complete() { creating.value = false; },
        url: BASE_URL + '/api/directory/create/',
        type: 'POST',
        data: { name: draft.trim(), parent_id: parent.id, language: getCurrentLanguage() },
        success(resp) {
          if (!mounted) return;
          if (resp.error_message !== 'success') return ElMessage.error(resp.error_message);
          if (parent.id === getCurrentPath()?.id) {
            if (new_dir_name.value === draft) new_dir_name.value = '';
            refreshCurrentDirectory();
          }
        },
        error: showHttpError,
      });
    };

    const submitDeleteDirectory = (id) => {
      $.ajax({
        url: `${BASE_URL}/api/directory/delete/`,
        type: "POST",
        data: {
          id: id,
          language: getCurrentLanguage(),
        },
        success(resp){
            if(resp.error_message !== 'success'){
              ElMessage({
                message: resp.error_message,
                type: 'error',
              })
            }else{
              refreshCurrentDirectory();
              ElMessage({
                message: t('fileDisk.deleted'),
                type: 'success',
              })
            }
        },
        error: showHttpError
     })
    }

    const selecting = ref(false);
    const chosen = ref(new Set());
    const batchStatus = ref('');
    const moving = ref(false);
    let downloadAbort;
    const selectedFiles = () => files.value.filter(file => chosen.value.has(file.id));
    const startSelection = async () => {
      locatedId.value = null;
      selecting.value = true;
      await nextTick();
      document.querySelector('.batch-toolbar button')?.focus({ preventScroll: true });
    };
    let lastSelectedId = null;
    const toggleFile = (id, range) => {
      const add = !chosen.value.has(id);
      const toggle = key => add ? chosen.value.add(key) : chosen.value.delete(key);
      if (range && lastSelectedId !== null) {
        const start = files.value.findIndex(file => file.id === lastSelectedId);
        const end = files.value.findIndex(file => file.id === id);
        if (start >= 0 && end >= 0) {
          for (let i = Math.min(start, end); i <= Math.max(start, end); i++) toggle(files.value[i].id);
        }
      } else {
        toggle(id);
      }
      lastSelectedId = id;
    };
    const toggleAll = () => {
      lastSelectedId = null;
      chosen.value = chosen.value.size === files.value.length ? new Set() : new Set(files.value.map(file => file.id));
    };
    const handleSelectionKey = event => {
      if (!selecting.value || event.isComposing || event.defaultPrevented) return;
      if (event.key === 'Escape') exitSelection();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && !batchStatus.value) {
        event.preventDefault();
        if (chosen.value.size !== files.value.length) toggleAll();
      }
    };
    const exitSelection = () => {
      if (moving.value) return;
      if (downloadAbort) {
        downloadAbort.abort();
        return;
      }
      lastSelectedId = null;
      chosen.value.clear();
      selecting.value = false;
    };
    watch(raw_files, () => {
      if (delete_dialog_visible.value && delete_dialog_type.value === 'batch') closeDeleteDialog();
      if (downloadAbort) chosen.value.clear();
      else exitSelection();
    });

    const moveToTrash = async (targets) => {
      if (moving.value || !targets.length) return;
      const owner = store.state.user.username;
      const valid = () => is_logined.value && owner === store.state.user.username;
      moving.value = true;
      batchStatus.value = t('library.working');
      let moved = 0;
      try {
        while (moved < targets.length && valid()) {
          const batch = targets.slice(moved, moved + 200);
          const single = targets.length === 1;
          const data = single ? { id: batch[0].id, revision: batch[0].revision }
            : { items: batch.map(file => file.id + ':' + file.revision).join(',') };
          const resp = await $.ajax({
            url: BASE_URL + (single ? '/api/file/trash/' : '/api/file/trash-batch/'),
            type: 'POST', data: { ...data, language: getCurrentLanguage() },
          });
          if (!valid()) return;
          if (resp.error_message !== 'success') throw new Error(resp.error_message);
          if (batch.some(file => file.id === Number(store.state.reading.file_id))) store.dispatch('cleanReadingInfo');
          moved += batch.length;
        }
        if (valid()) ElMessage.success(t('library.moved'));
      } catch (error) {
        if (valid()) ElMessage.error(moved ? t('library.partial', { count: moved })
          : error.message || getHttpErrorMessage(t, error.status));
      } finally {
        moving.value = false;
        batchStatus.value = '';
        if (mounted && valid()) refreshCurrentDirectory();
      }
    };

    const syncBreadcrumbs = (listing) => {
      if (listing.paths?.length) {
        applyPathsInfo({ paths: listing.paths, path_level: listing.paths.length - 1 });
      }
    };

    const showLocated = async (listing, id) => {
      abortActiveDirectoryRequest();
      syncBreadcrumbs(listing);
      resolveDirectoryRequest(listing.directories, listing.files);
      libraryMode.value = '';
      locatedId.value = id;
      clearTimeout(highlightTimer);
      await nextTick();
      const row = document.querySelector(`[data-disk-item="${id}"]`);
      row?.scrollIntoView({ block: 'center', inline: 'nearest' });
      row?.querySelector('.entry-name')?.focus({ preventScroll: true });
      highlightTimer = setTimeout(() => { locatedId.value = null; }, 3200);
    };

    const requestDirectoryById = (id, onSuccess, resetSort = false) => {
      loadDirectory({
        url: `${BASE_URL}/api/directory/id/`,
        data: {
          parent_id: id,
          language: getCurrentLanguage(),
        },
        onSuccess,
        resetSort,
      });
    }

    const refreshCurrentDirectory = () => {
      const currentPath = getCurrentPath();
      if (!currentPath) {
        requestDirectoryRoot();
        return;
      }
      requestDirectoryById(currentPath.id);
    }

    const requestDirectoryRoot = (resetSort = true) => {
      loadDirectory({
        url: `${BASE_URL}/api/directory/init/`,
        data: {
          language: getCurrentLanguage(),
        },
        onSuccess(resp) {
          applyPathsInfo(createRootPathsInfo(resp.root_id));
        },
        resetSort,
      });
    }

    const buildNextPathsInfo = (path_level, directory_id, directory_name, go_back) => {
      let pathsOld = Array.from(store.state.file.paths);
      if (go_back) {
        pathsOld.splice(path_level + 1)
        return { path_level, paths: pathsOld };
      }

      const nextPathLevel = path_level + 1;
      pathsOld.splice(nextPathLevel);
      pathsOld.push({
        level: nextPathLevel,
        id: directory_id,
        name: directory_name,
      });

      return { path_level: nextPathLevel, paths: pathsOld };
    }

    const refresh = (path_level, directory_id, directory_name, go_back) => {
      const nextPathsInfo = buildNextPathsInfo(path_level, directory_id, directory_name, go_back);
      applyPathsInfo(nextPathsInfo);
      requestDirectoryById(directory_id, undefined, true);
    }

    const refreshCurrentPath = () => {
      refreshCurrentDirectory();
    }

    const goToRootDirectory = () => {
      const rootPath = paths.value[0];
      if (!rootPath) {
        requestDirectoryRoot();
        return;
      }

      applyPathsInfo(createRootPathsInfo(rootPath.id));
      requestDirectoryRoot();
    }

    const goToParentDirectory = () => {
      if (!can_go_parent_directory.value) return;

      const parentPath = paths.value[path_level.value - 1];
      if (!parentPath) return;

      refresh(parentPath.level, parentPath.id, parentPath.name, true);
    }

    const judgeDiskOrToLogin = () => {
      if(is_logined.value){
        if(store.state.firstLogin){
          requestDirectoryRoot();
          store.commit("cleanFirstLogin");
        }else refreshCurrentDirectory();
      }
      store.commit("cleanAutoLogin");
    }

    watch(() => store.state.autoLogin, (autoLogin) => {
      if (autoLogin) {
        judgeDiskOrToLogin();
      }
    })
    watch(has_active_disk_modal, (active, previousActive) => {
      if (active) {
        setDiskModalBodyLock(true);
        return;
      }

      if (previousActive === undefined) {
        setDiskModalBodyLock(false);
      }
    }, { immediate: true })
    watch(rename_draft, () => {
      if (rename_validation_message.value) {
        rename_validation_message.value = '';
      }
    })
    watch([upload_dialog_visible, isUploading, creating], () => cancelSwitch());
    onMounted(() => {
      judgeDiskOrToLogin();
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', cancelSwitch);
        window.addEventListener('blur', cancelSwitch);
      }
    })
    let mounted = true;
    onBeforeUnmount(() => {
      mounted = false;
      downloadAbort?.abort();
      clearTimeout(highlightTimer);
      abortActiveDirectoryRequest();
      if (typeof window !== 'undefined') {
        cancelSwitch();
        window.removeEventListener('resize', cancelSwitch);
        window.removeEventListener('blur', cancelSwitch);
      }
      if (typeof document !== 'undefined') {
        document.body.classList.remove('disk-modal-open');
      }
    })

    const fileList = ref([]);
    const elFileList = ref([]);
    let percentage = ref(0);
    let ossUploadModulePromise = null;

    const loadOssUploadModule = () => {
      if (!ossUploadModulePromise) {
        ossUploadModulePromise = import(
          /* webpackChunkName: "oss-uploader" */
          './ossUpload.async'
        );
      }

      return ossUploadModulePromise;
    }

    /* ---------------------------------------------------------------- *
     * 上传票据与错误分类。
     *
     * 传输侧的错误必须能被区分开：后端鉴权失败不能在批内反复重试，
     * 后端业务错误与凭证作用域异常属于不可重试，只有 OSS 网络/瞬时
     * 故障才交给上传模块自带的退避重试。
     * ---------------------------------------------------------------- */
    const TRANSFER_ERROR_CODES = Object.freeze({
      BACKEND_AUTH: 'backend_auth',
      BACKEND_BUSINESS: 'backend_business',
      BACKEND_HTTP: 'backend_http',
      // 与 ossUpload.async.js 中的 CREDENTIAL_SCOPE_ERROR_CODE 保持一致。
      CREDENTIAL_SCOPE: 'credential_scope',
    });

    const createTransferError = (
      code,
      message,
      {
        status = 0,
        retryable = false,
      } = {}
    ) => {
      const error = new Error(message || '');

      error.code = code;
      error.transferRetryable = retryable;

      if (status) {
        error.status = status;
      }

      return error;
    }

    const isAuthenticationTransferError = (error) => (
      error?.code === TRANSFER_ERROR_CODES.BACKEND_AUTH
    )

    // 鉴权失败/凭证作用域异常会中止整批上传，
    // 不再继续请求剩余文件。
    const isBatchStoppingTransferError = (error) => (
      isAuthenticationTransferError(error) ||
      error?.code === TRANSFER_ERROR_CODES.CREDENTIAL_SCOPE
    )

    const getUploadErrorMessage = (
      error,
      fileName
    ) => {
      if (
        error?.code ===
        TRANSFER_ERROR_CODES.CREDENTIAL_SCOPE
      ) {
        return t(
          'fileDisk.uploadCredentialScopeInvalid'
        );
      }

      if (
        [
          TRANSFER_ERROR_CODES.BACKEND_AUTH,
          TRANSFER_ERROR_CODES.BACKEND_BUSINESS,
          TRANSFER_ERROR_CODES.BACKEND_HTTP,
        ].includes(error?.code) &&
        error?.message
      ) {
        return error.message;
      }

      return t(
        'fileDisk.uploadFailed',
        {
          name: fileName,
        }
      );
    }

    // 日志只保留排查所需的分类信息，绝不输出 JWT、AK/SK、securityToken
    // 或完整签名 URL。
    const describeTransferErrorForLog = (error) => ({
      name: error?.name,
      code: error?.code,
      status: error?.status,
      message: typeof error?.message === 'string'
        ? error.message
          .replace(/(https?:\/\/[^\s?#]+)\?[^\s]*/gi, '$1?<redacted>')
          .slice(0, 200)
        : '',
    });

    const normalizeTicketText = (value) => (
      typeof value === 'string' ? value.trim() : ''
    );

    const hasAllTicketFields = (record) => (
      Object.values(record).every((value) => value !== '')
    );

    const readTicketScope = (ticket) => Object.freeze({
      bucket: normalizeTicketText(ticket?.bucket),
      region: normalizeTicketText(ticket?.region),
      objectKey: normalizeTicketText(ticket?.objectKey),
    });

    const readTicketCredentials = (ticket) => ({
      accessKeyId: normalizeTicketText(ticket?.accessKeyId),
      accessKeySecret: normalizeTicketText(ticket?.accessKeySecret),
      securityToken: normalizeTicketText(ticket?.securityToken),
    });

    const failCredentialScope = () => (
      createTransferError(
        TRANSFER_ERROR_CODES.CREDENTIAL_SCOPE,
        t('fileDisk.uploadCredentialScopeInvalid')
      )
    );

    // 初始票据：冻结作用域，并要求凭证字段完整。
    const freezeTicketScope = (ticket) => {
      const scope = readTicketScope(ticket);

      if (
        !hasAllTicketFields(scope) ||
        !/^stage\/[1-9]\d*\/[0-9a-f]{32}$/.test(scope.objectKey) ||
        !hasAllTicketFields(readTicketCredentials(ticket))
      ) {
        throw failCredentialScope();
      }

      return scope;
    };

    // 刷新票据：必须与冻结作用域完全一致，否则 fail closed。
    const assertTicketScopeUnchanged = (ticket, scope) => {
      const nextScope = readTicketScope(ticket);

      if (
        !hasAllTicketFields(nextScope) ||
        !hasAllTicketFields(readTicketCredentials(ticket)) ||
        nextScope.bucket !== scope.bucket ||
        nextScope.region !== scope.region ||
        nextScope.objectKey !== scope.objectKey
      ) {
        throw failCredentialScope();
      }
    };

    // 登录会话失效后不再向后端重复请求刷新票据。
    let upload_session_invalid = false;

    const requestStsTicket = ({
      target,
      isRefresh = false,
      objectKey = "",
    }) => {
      return new Promise((resolve, reject) => {
        $.ajax({
          url: `${BASE_URL}/api/oss/sts/`,
          type: 'POST',
          data: {
            upload_protocol: "2",
            object_key: objectKey,
            string_of_path: target.stringOfPath,
            filename: target.filename,
            parent_id: target.parentId,
            language: getCurrentLanguage(),
            usage: "SINGLE_FILE_UPLOAD",
          },

          success(resp) {
            const result = resp.error_message;

            if (
              result !== 'success' &&
              result !== 'same_file_name'
            ) {
              const message =
                result ||
                t('common.unknownError');

              reject(
                createTransferError(
                  TRANSFER_ERROR_CODES.BACKEND_BUSINESS,
                  message
                )
              );

              return;
            }

            // 只在用户主动开始该文件上传时提示一次。
            // STS 后台刷新不得重复提示覆盖信息。
            if (
              result === 'same_file_name' &&
              !isRefresh
            ) {
              ElMessage.warning(
                t('fileDisk.overwriteSameName')
              );
            }

            resolve(resp);
          },

          error(resp) {
            const status =
              Number(resp?.status) || 0;

            const message =
              getHttpErrorMessage(
                t,
                status
              );

            const isAuthFailure =
              status === 401 ||
              status === 403;

            if (isAuthFailure) {
              upload_session_invalid = true;
            }

            reject(
              createTransferError(
                isAuthFailure
                  ? TRANSFER_ERROR_CODES.BACKEND_AUTH
                  : TRANSFER_ERROR_CODES.BACKEND_HTTP,
                message,
                {
                  status,
                  retryable: !isAuthFailure,
                }
              )
            );
          },
        });
      });
    };

    /**
     * 构造交给 ali-oss 官方刷新机制的 refreshSTSToken 回调。
     *
     * 仍然请求同一个 stringOfPath / parentId / filename，并校验新票据
     * 与初始作用域完全一致。
     */
    const createTicketRefresher = (target, scope) => async () => {
      if (upload_session_invalid) {
        throw createTransferError(
          TRANSFER_ERROR_CODES.BACKEND_AUTH,
          t('common.unauthorized')
        );
      }

      const ticket = await requestStsTicket({
        target,
        isRefresh: true,
        objectKey: scope.objectKey,
      });

      assertTicketScopeUnchanged(ticket, scope);

      return ticket;
    };

    const handleChange = (file, files) => {
      fileList.value = files.map(f => f.raw);
      elFileList.value = [...files];
    }

    const handleRemove = (file, files) => {
      fileList.value = files.map(f => f.raw);
      elFileList.value = [...files];
    }

    const clearSelectedFiles = () => {
      if (isUploading.value) return;

      fileList.value = [];
      elFileList.value = [];
      show_upload_progress.value = false;
      resetUploadProgressState();
    }

    // 用于新uploadAll的函数
    const removeUploadedFile = (file) => {
      fileList.value = fileList.value.filter(
        (item) => item !== file
      );

      elFileList.value = elFileList.value.filter(
        (item) => item.raw !== file
      );
    };

    /**
     * 冻结本次上传的目标目录。
     *
     * 上传开始后，本批所有文件的 STS 请求、STS 刷新、objectKey 校验和
     * /api/file/insert/ 都只使用这份快照，不再读取当前导航状态，
     * 避免异步过程中 UI 切换目录把文件登记到别的逻辑目录。
     */
    const freezeUploadTarget = () => {
      const currentPath = paths.value[path_level.value] ?? null;

      if (!currentPath) return null;

      return Object.freeze({
        stringOfPath: paths.value
          .map((path) => `${path.id}/`)
          .join(''),
        parentId: currentPath.id,
      });
    };

    // 新上传主接口，实现了显示分片上传、实时进度回调及补全部分兜底逻辑
    const uploadAll = async () => {
      // 防止程序调用或快速重复点击造成重复上传。
      if (isUploading.value) {
        return;
      }

      const filesToUpload = [...fileList.value];

      if (filesToUpload.length === 0) return;

      // 目标目录在本批上传开始时冻结。
      const frozenTarget = freezeUploadTarget();

      if (!frozenTarget) {
        ElMessage.error(
          t('fileDisk.uploadTargetUnavailable')
        );
        return;
      }

      percentage.value = 0;
      upload_stage.value = UPLOAD_STAGES.IDLE;
      active_upload_file_name.value = '';
      show_upload_progress.value = true;
      isUploading.value = true;
      upload_session_invalid = false;

      // 空文件按1字节计算，避免全部为空文件时除以0。
      const totalBytes = filesToUpload.reduce(
        (sum, file) => sum + Math.max(file.size, 1),
        0
      );

      let completedBytes = 0;
      let failedCount = 0;

      try {
        // 保持原来的串行文件上传逻辑。
        // 每个文件内部的分片则由OSS SDK并发上传。
        for (const file of filesToUpload) {
          const currentFileBytes = Math.max(
            file.size,
            1
          );

          active_upload_file_name.value = file.name;
          upload_stage.value = UPLOAD_STAGES.TRANSFER;

          try {
            await uploadFile(
              file,
              frozenTarget,
              (currentFileProgress) => {
                const normalizedProgress = Math.min(
                  1,
                  Math.max(
                    0,
                    Number(currentFileProgress) || 0
                  )
                );

                const uploadedBytes =
                  completedBytes +
                  currentFileBytes * normalizedProgress;

                const currentPercentage = Math.floor(
                  uploadedBytes / totalBytes * 100
                );

                // 最后的1%留给insertFileInfo。
                // 避免OSS上传完成但数据库写入失败时显示100%。
                percentage.value = Math.min(
                  99,
                  currentPercentage
                );
              }
            );

            completedBytes += currentFileBytes;

            // 单个文件登记完成后同步进度；100%留给整批收尾。
            percentage.value = Math.min(
              99,
              Math.floor(
                completedBytes / totalBytes * 100
              )
            );

            // 只有OSS上传和数据库写入都成功，才从列表移除。
            removeUploadedFile(file);
          } catch (error) {
            failedCount += 1;

            // 当前文件失败后恢复到此前真正成功的字节进度。
            percentage.value = Math.floor(
              completedBytes / totalBytes * 100
            );

            console.warn(
              'Upload failed but handled:',
              file.name,
              describeTransferErrorForLog(error)
            );

            // 登录会话失效或凭证作用域异常时，继续传后续文件没有意义。
            if (isBatchStoppingTransferError(error)) {
              break;
            }

            // 不throw，继续处理后面的文件。
            // 失败文件仍保留在选择列表中，用户可以再次上传。
          }
        }

        refreshCurrentDirectory();

        // 整批文件的 OSS 传输与数据库登记都成功后才显示100%。
        percentage.value = failedCount === 0
          ? 100
          : Math.floor(completedBytes / totalBytes * 100);
      } finally {
        isUploading.value = false;
        upload_stage.value = UPLOAD_STAGES.IDLE;
        active_upload_file_name.value = '';
      }
    };

    const uploadFile = async (
      file,
      frozenTarget,
      onProgress
    ) => {
      const target = Object.freeze({
        stringOfPath: frozenTarget.stringOfPath,
        parentId: frozenTarget.parentId,
        filename: file.name,
      });

      try {
        const ticket = await requestStsTicket({ target });
        const scope = freezeTicketScope(ticket);

        const { uploadFileToOss } =
          await loadOssUploadModule();

        await uploadFileToOss({
          file,
          ticket,
          onProgress,
          refreshTicket: createTicketRefresher(
            target,
            scope
          ),
        });

        // 阶段二：元数据登记，100% 继续保留给完整收尾。
        upload_stage.value = UPLOAD_STAGES.FINALIZING;
        percentage.value = Math.min(99, percentage.value);

        await insertFileInfo({
          objectKey: scope.objectKey,
          stringOfPath: target.stringOfPath,
          parentId: target.parentId,
          filename: target.filename,
        });
      } catch (error) {
        console.error(
          `Upload failed: ${target.filename}`,
          describeTransferErrorForLog(error)
        );

        // 用户提示只在上传编排层产生一次。
        ElMessage.error(
          getUploadErrorMessage(
            error,
            file.name
          )
        );

        throw error;
      }
    };

    const insertFileInfo = ({
      objectKey,
      stringOfPath,
      parentId,
      filename,
    }) => {
      return new Promise((resolve, reject) => {
          $.ajax({
            url: `${BASE_URL}/api/file/insert/`,
            type: 'POST',
            data: {
              object_key: objectKey,
              string_of_path: stringOfPath,
              filename,
              parent_id: parentId,
              language: getCurrentLanguage(),
            },
            success(resp) {
              if (resp.error_message !== 'success') {
                reject(
                  createTransferError(
                    TRANSFER_ERROR_CODES.BACKEND_BUSINESS,
                    resp.error_message ||
                      t('common.unknownError')
                  )
                );
                return;
              }
              resolve(resp);
            },

            error(resp) {
              const status = Number(resp?.status) || 0;

              const message = getHttpErrorMessage(
                  t,
                  status
                );

              const isAuthFailure = status === 401 || status === 403;

              if (isAuthFailure) upload_session_invalid = true;

              reject(
                createTransferError(
                  isAuthFailure
                    ? TRANSFER_ERROR_CODES.BACKEND_AUTH
                    : TRANSFER_ERROR_CODES.BACKEND_HTTP,
                  message,
                  {
                    status,
                    retryable: false,
                  }
                )
              );
            },
          });
        }
      );
    };

    const SUPPORTED_READING_FILE_TYPES = new Set(['pdf', 'md', 'docx', 'xlsx', 'xls', 'pptx']);

    const setReadingFileInfo = (id, file_name, file_type) => {
        const normalizedType = typeof file_type === 'string'
          ? file_type.trim().toLowerCase().replace(/^\./, '')
          : '';

        if (!SUPPORTED_READING_FILE_TYPES.has(normalizedType)) {
          ElMessage.warning(t('reading.unsupportedFileType'));
          return;
        }

        store.commit("setReadingFileId", id);
        store.commit("setReadingFileName", file_name);
        store.commit("setReadingFileType", normalizedType);
        ElMessage.info({
          message: t('fileDisk.selected'),
          customClass: 'disk-selection-message',
        });
    }

    const getFileURL = async (id, revision, signal) => {
      signal?.throwIfAborted();
      const request = $.ajax({
        url: BASE_URL + '/api/file/url/', type: 'POST',
        data: { id, revision, language: getCurrentLanguage() },
      });
      const abort = () => request.abort();
      signal?.addEventListener('abort', abort, { once: true });
      let resp;
      try {
        resp = await request;
      } catch (error) {
        throw new Error(getHttpErrorMessage(t, error.status));
      } finally {
        signal?.removeEventListener('abort', abort);
      }
      if (resp.error_message !== 'success' || !resp.url) throw new Error(resp.error_message || t('common.unknownError'));
      return resp.url;
    };

    const saveLink = (url, filename) => {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    const downloadFile = async (id, name, revision) => {
      try {
        saveLink(await getFileURL(id, revision), name);
        ElMessage.info(t('fileDisk.downloadStarted'));
      } catch (error) {
        ElMessage.error(error.message || t('common.networkError'));
      }
    };

    const downloadSelection = async () => {
      const targets = selectedFiles();
      if (!targets.length || batchStatus.value) return;
      if (targets.length === 1) {
        const file = targets[0];
        return downloadFile(file.id, file.name, file.revision);
      }
      const controller = new AbortController();
      downloadAbort = controller;
      batchStatus.value = t('library.working');
      try {
        const filename = 'Notes.zip';
        const handle = await window.showSaveFilePicker?.({ suggestedName: filename,
          types: [{ description: 'ZIP', accept: { 'application/zip': ['.zip'] } }] });
        const { writeZip } = await import('./batchDownload');
        const blob = await writeZip(targets, handle, controller.signal, getFileURL, current => {
          batchStatus.value = t('library.packing', { current, total: targets.length });
        }, t('library.tooLarge'));
        if (blob) {
          const url = URL.createObjectURL(blob);
          saveLink(url, filename);
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
        ElMessage.success(t('fileDisk.downloadStarted'));
      } catch (error) {
        if (!controller.signal.aborted && error.name !== 'AbortError') {
          ElMessage.error(error.name === 'Error' && error.message ? error.message : t('library.zipFailed'));
        }
      } finally {
        downloadAbort = null;
        batchStatus.value = '';
        if (!chosen.value.size) exitSelection();
      }
    };

    return{
      selecting, startSelection, handleSelectionKey, chosen, moving, batchStatus, toggleFile, toggleAll, exitSelection, downloadSelection,
      libraryMode, locatedId, showLocated, refreshCurrentDirectory, releaseDiskModalBodyLockIfIdle,
      t,
      is_logined,
      path_level,
      paths,
      directories,
      files,
      desktop_sort_columns,
      sort_directions: SORT_DIRECTIONS,
      mobile_sort_visible,
      mobile_sort_options,
      mobile_current_sort_label,
      mobile_sort_trigger_label,
      is_default_sort,
      isMobileSortOptionActive,
      openMobileSortSheet,
      applyMobileSortOption,
      toggleSort,
      breadcrumbs,
      can_go_parent_directory,
      directoryLoading, directoryHint, creating, createHint,
      show_directory_feedback,
      directory_feedback_message,
      directory_feedback_detail,
      directory_feedback_tone,
      new_dir_name, directoryNameError, handleCreateEnter,
      show_upload_progress,
      upload_dialog_visible,
      upload_dialog_title,
      rename_input_ref,
      rename_dialog_visible,
      rename_dialog_type,
      rename_dialog_title,
      rename_original_name,
      rename_draft,
      rename_validation_message,
      handleRenameBackdropPointerDown,
      handleRenameBackdropPointerUp,
      resetRenameBackdropPointer,
      delete_dialog_visible,
      delete_dialog_type,
      delete_dialog_title,
      delete_target_name,
      handleDeleteBackdropPointerDown,
      handleDeleteBackdropPointerUp,
      resetDeleteBackdropPointer,
      selection_value,
      selection_options,
      dragPosition, switchPosition, startSwitch, moveSwitch, finishSwitch, cancelSwitch, switchKey, chooseSwitch,
      is_upload_idle,
      displayPathName,
      elFileList,
      percentage,
      upload_status_text,
      current_upload_target,
      openUploadDialog,
      closeUploadDialog,
      handleUploadDialogAfterLeave,
      openRenameDialog,
      cancelRenameDialog,
      handleRenameEnter,
      confirmRenameDialog,
      handleRenameDialogAfterLeave,
      openDeleteDialog,
      closeDeleteDialog,
      handleDeleteDialogAfterLeave,
      confirmDeleteDialog,
      submitCreateDirectory,
      goToRootDirectory,
      requestDirectoryRoot,
      refresh,
      refreshCurrentPath,
      goToParentDirectory,
      handleChange,
      handleRemove,
      clearSelectedFiles,
      isUploading,
      uploadAll,
      setReadingFileInfo,
      downloadFile,
    }
  }
}
</script>

<style scoped>
div.content-field.file-disk-page {
  margin-top: 8px;
  padding: 10px 14px 14px;
  border: 1px solid var(--border-soft);
  border-radius: 16px;
  background: var(--content-panel-bg);
  box-shadow: var(--shadow-medium);
  backdrop-filter: blur(18px) saturate(145%);
  -webkit-backdrop-filter: blur(18px) saturate(145%);
  --entry-meta-width: 10rem;
  --entry-actions-width: 7rem;
}

div.content-field.login-reminder-field {
  margin-top: 20px;
}

.login-reminder-field :deep(.card) {
  width: min(100%, 28rem);
  margin: 0 auto;
}

.disk-card-body {
  padding: 0;
}

.batch-toolbar {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--surface-card-strong);
  border-radius: 14px;
  padding: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  color: var(--text-primary);
  font-size: .9rem;
}
.batch-toolbar strong { margin-inline-end: auto; }
.batch-toolbar button {
  background: var(--surface-accent);
  color: var(--text-accent);
  border: 0;
  border-radius: 12px;
  padding: 8px 12px;
  font-weight: 600;
}
.batch-toolbar button.danger { color: var(--danger); background: var(--surface-soft); }
.batch-toolbar button:disabled, .entry-name:disabled { opacity: .55; }
.batch-check {
  display: grid;
  place-items: center;
  flex: 0 0 21px;
  height: 21px;
  border: 1px solid var(--text-secondary);
  border-radius: 6px;
}
[aria-pressed="true"] .batch-check { background: var(--accent); border-color: var(--accent); color: white; }

.disk-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.breadcrumb-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 24rem;
  min-width: 0;
}

.breadcrumb-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.page-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

.breadcrumb-scroll {
  flex: 1 1 0;
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}

.path-separator { color: var(--text-muted); }

.breadcrumb-item-text {
  flex: none;
  min-width: 44px;
  max-width: min(18rem, 100%);
  min-height: 36px;
  padding: 0 6px;
  border: 0;
  border-radius: 9px;
  background: none;
  color: var(--text-secondary);
  font-size: .94rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.breadcrumb-item-text[aria-current] {
  color: var(--text-primary);
  font-weight: 700;
}

@media (hover: hover) {
  .breadcrumb-item-text:hover {
    background: var(--surface-soft-hover);
    color: var(--text-accent);
  }

  .entry-sort-button:hover {
    color: var(--text-accent);
  }
}

/* The circular face can be smaller than the touch target. */
.icon-action {
  --face-size: 38px;
  --face-border: var(--border-strong);
  --face-fill: var(--surface-card-strong);
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--face-size);
  height: var(--face-size);
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-secondary);
  line-height: 1;
}

.icon-action::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  margin: auto;
  width: var(--face-size);
  height: var(--face-size);
  border: 1px solid var(--face-border);
  border-radius: inherit;
  background-color: var(--face-fill);
  pointer-events: none;
  transition: background-color var(--dur-release) var(--ease-out),
              border-color var(--dur-release) var(--ease-out);
}

.icon-action:disabled {
  --face-border: var(--border-soft);
  --face-fill: var(--surface-soft);
  cursor: not-allowed;
  color: var(--text-muted);
}

.icon-action:disabled::before { transition: none; }

.mobile-sort-trigger,
.mobile-parent-action {
  display: none;
}

.mobile-sort-trigger--active {
  --face-border: var(--border-accent);
  --face-fill: var(--surface-accent);
  color: var(--text-accent);
}

@media (hover: hover) {
  .icon-action:not(:disabled):hover {
    --face-border: var(--border-accent);
    --face-fill: var(--surface-soft-hover);
    color: var(--text-accent);
  }

  .icon-action:hover::before {
    transition-duration: var(--dur-press);
  }

  .icon-action--danger:not(:disabled):hover {
    --face-border: color-mix(in srgb, var(--danger) 42%, var(--border-strong));
    --face-fill: color-mix(in srgb, var(--danger) 12%, var(--surface-soft-hover));
    color: color-mix(in srgb, var(--danger) 92%, var(--text-primary));
  }
}

.table-header {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.directory-feedback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 240px;
  margin: 12px 0 6px;
  padding: 28px 20px;
  border-radius: 18px;
  text-align: center;
}

.directory-feedback__message {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-secondary);
  line-height: 1.5;
}

.directory-feedback__detail {
  max-width: 32rem;
  color: var(--text-secondary);
  font-size: 0.86rem;
  line-height: 1.6;
  word-break: break-word;
}

.disk-results { position: relative; display: flow-root; }
.directory-loading { min-height: 13rem; }
.directory-empty-icon { margin-bottom: 6px; color: var(--text-accent); }

.directory-feedback--error .directory-feedback__message {
  color: color-mix(in srgb, var(--danger) 88%, var(--text-primary));
}

.entry-card + .entry-card {
  margin-top: 6px;
}

.entry-row {
  display: grid;
  grid-template-columns: minmax(0, 1.8fr) var(--entry-meta-width) var(--entry-meta-width) var(--entry-actions-width);
  align-items: center;
  gap: 10px;
  padding: 8px 11px;
  border: 1px solid var(--border-muted);
  border-radius: 12px;
  background: var(--surface-card-strong);
}

@media (hover: hover) {
  .entry-card:hover .entry-row {
    background: var(--surface-soft-hover);
    border-color: var(--border-accent);
  }
}

.entry-card:focus-within .entry-row {
  border-color: var(--border-accent);
}

.entry-row--header {
  margin: 8px 0 4px;
  padding: 0 12px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.entry-sort-button {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  min-width: 0;
  width: 100%;
  padding: 6px 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  text-align: left;
}

.entry-sort-button:focus {
  outline: none;
}

.entry-sort-button:focus-visible {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-soft) 88%, transparent);
}

.entry-sort-button.is-active {
  color: var(--text-accent);
}

.entry-sort-button__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry-sort-button__indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 0.95rem;
  height: 0.95rem;
  color: var(--text-secondary);
  opacity: .78;
}

.entry-sort-button.is-active .entry-sort-button__indicator {
  opacity: 1;
}

@media (hover: hover) {
  .entry-sort-button:hover .entry-sort-button__indicator {
    opacity: 1;
  }
}

.entry-sort-button__indicator.is-asc,
.entry-sort-button__indicator.is-desc {
  color: var(--text-accent);
}

.entry-name {
  min-height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 8px;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
}

@media (hover: hover) {
  .entry-name--interactive:hover {
    color: var(--text-accent);
  }
}

.entry-name__text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.93rem;
  font-weight: 600;
  line-height: 1.4;
}

.entry-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.entry-icon--directory {
  width: 1.125rem;
  height: 1.125rem;
  line-height: 0;
}

.entry-card--directory .entry-icon--directory {
  width: 1.25rem;
  height: 1.25rem;
  color: var(--text-accent);
}

.entry-icon__svg {
  display: block;
  width: 100%;
  height: 100%;
}

.icon-action__svg {
  display: block;
  width: 1.125rem;
  height: 1.125rem;
  flex-shrink: 0;
  margin: 0;
}

.entry-card--directory .entry-name__text {
  line-height: 1.25;
}

.entry-type-badge {
  flex-shrink: 0;
  max-width: 30%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 2.75rem;
  padding: 0.12rem 0.4rem;
  border-radius: 999px;
  background: var(--surface-accent);
  color: var(--text-accent);
  font-size: 0.69rem;
  font-weight: 700;
  text-align: center;
  letter-spacing: 0.04em;
}

.entry-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  font-size: .8rem;
}

.entry-meta__label {
  display: none;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--text-secondary);
  letter-spacing: 0.04em;
}

.entry-meta__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry-meta--placeholder {
  color: transparent;
  user-select: none;
}

.entry-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 6px;
  min-width: max-content;
}

.entry-actions .icon-action {
  --face-size: 32px;
}

@media (max-width: 767px), (any-pointer: coarse) {
  .icon-action { --face-size: 36px; }
  .entry-actions .icon-action { --face-size: 34px; }
  .breadcrumb-actions, .page-actions { gap: 2px; }
}

.entry-actions--header {
  justify-content: flex-end;
  color: var(--text-secondary);
}

:deep(.el-popover__reference) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.upload-dialog__shell {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  --upload-switcher-radius: 999px;
  --upload-accent-surface: color-mix(in srgb, var(--accent) 6%, var(--surface-accent-strong));
  --upload-accent-surface-hover: color-mix(in srgb, var(--accent) 10%, var(--surface-soft-hover));
  --upload-accent-surface-disabled: color-mix(in srgb, var(--accent) 5%, var(--surface-card-muted));
}

.upload-switcher {
  --switch-gap: 4px;
  position: relative;
  display: inline-flex;
  align-items: center;
  align-self: center;
  gap: var(--switch-gap);
  padding: 4px;
  border: 1px solid
    color-mix(
      in srgb,
      var(--border-soft) 82%,
      transparent
    );
  border-radius: var(--upload-switcher-radius);
  background:
    color-mix(
      in srgb,
      var(--surface-card-muted) 94%,
      transparent
    );
  box-shadow:
    inset 0 1px 0
    color-mix(
      in srgb,
      var(--surface-card-strong) 18%,
      transparent
    );

  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  touch-action: pan-y pinch-zoom;
}

.upload-switcher__thumb {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc((100% - 8px - var(--switch-gap)) / 2);
  transform: translateX(calc(var(--switch-position) * (100% + var(--switch-gap))));
  transition: transform var(--dur-panel) var(--ease-out);
  border-radius: 999px;
  background:
    color-mix(
      in srgb,
      var(--surface-card-strong) 94%,
      transparent
    );
  box-shadow:
    0 8px 16px
      color-mix(
        in srgb,
        var(--accent-soft) 36%,
        transparent
      ),
    inset 0 1px 0
      color-mix(
        in srgb,
        var(--surface-card-strong) 38%,
        transparent
      );
  pointer-events: none;
}

.upload-switcher.is-interacting .upload-switcher__option { cursor: grabbing; }

.upload-switcher.is-interacting .upload-switcher__thumb {
  transition: none;
}

.upload-switcher__option {
  position: relative;
  z-index: 1;
  min-width: 5.2rem;
  flex: 1 0 0;
  min-height: 2.1rem;
  padding: 0 0.9rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;

  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: pan-y pinch-zoom;
}

.upload-switcher__option.is-active {
  color: var(--text-primary);
  background: transparent;
  box-shadow: none;
}

@media (hover: hover) and (pointer: fine) {
  .upload-switcher:not(.is-interacting)
    .upload-switcher__option:not(.is-active):hover {
    color: var(--text-accent);
    background:
      color-mix(
        in srgb,
        var(--accent) 8%,
        var(--surface-soft-hover)
      );
  }
}

.upload-switcher__option:focus {
  outline: none;
}

/*
 * 键盘仍然保留独立的可访问性焦点。
 * 它不会参与 Pointer 的 selected / pending 状态。
 */
.upload-switcher__option:focus-visible {
  box-shadow:
    0 0 0 2px
      color-mix(
        in srgb,
        var(--accent-soft) 82%,
        transparent
      ),
    inset 0 1px 0
      color-mix(
        in srgb,
        var(--surface-card-strong) 38%,
        transparent
      );
}

.upload-switcher__option:disabled {
  cursor: default;
}

.disk-simple-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}

.disk-simple-card--upload {
  gap: 12px;
}

.disk-simple-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.disk-simple-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface-card-muted) 78%, transparent);
}

.disk-simple-card__icon--directory {
  background: color-mix(in srgb, var(--accent) 10%, var(--surface-card-muted));
  color: var(--text-accent);
}

.disk-simple-card__icon--file {
  background: color-mix(in srgb, var(--accent-soft) 72%, var(--surface-card-muted));
  color: var(--text-accent);
}

.disk-simple-card__icon--danger {
  background: color-mix(in srgb, var(--danger) 10%, var(--surface-card-muted));
  color: color-mix(in srgb, var(--danger) 88%, var(--text-primary));
}

.disk-simple-card__title {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--text-primary);
}

.disk-simple-card__meta,
.disk-simple-card__hint {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.disk-simple-card__meta--danger,
.disk-simple-card__hint--danger {
  color: color-mix(in srgb, var(--danger) 82%, var(--text-primary));
}

.disk-simple-card__error {
  margin: -2px 2px 0;
  font-size: 0.76rem;
  line-height: 1.45;
  color: var(--notes-error);
  font-weight: 600;
}

.upload-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.disk-dialog-button.upload-clear-button {
  margin-right: auto;
  border-color: var(--border-strong);
  background: var(--surface-soft);
  color: var(--text-secondary);
}

@media (hover: hover) {
  .disk-dialog-button.upload-clear-button:not(:disabled):hover {
    border-color: var(--border-accent);
    background: var(--surface-soft-hover);
    color: var(--text-primary);
  }
}

.disk-dialog-button.upload-clear-button:disabled,
.disk-dialog-button.upload-clear-button:disabled:hover {
  border-color: var(--border-muted);
  background: color-mix(in srgb, var(--surface-soft) 55%, var(--surface-card-muted));
  color: var(--text-muted);
}

.upload-status {
  display: flex;
  align-items: baseline;
  gap: 10px;
  width: 100%;
  min-width: 0;
  margin-top: 10px;
  padding-inline: 12px;
  box-sizing: border-box;
}

.upload-status__name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--text-primary);
  font-size: 0.85rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.upload-status__stage {
  flex: 0 0 auto;
  margin-left: auto;
  color: var(--text-secondary);
  font-size: 0.78rem;
  font-weight: 600;
}

/* 总进度条：位于文件列表之后、操作按钮之前。 */
.upload-progress {
  width: 100%;
}

.mobile-sort-sheet {
  display: flex;
  flex-direction: column;
  gap: 10px;
  /* Grow with the options, then let only the list scroll. */
  max-height: 85vh;
  max-height: 85dvh;
  padding: 10px 14px max(12px, env(safe-area-inset-bottom, 0px));
  background: transparent;
}

.mobile-sort-sheet__handle,
.mobile-sort-sheet__header {
  flex: none;
}

.mobile-sort-sheet__handle {
  align-self: center;
  width: 2.5rem;
  height: 0.3rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--border-strong) 58%, var(--text-faint));
}

.mobile-sort-sheet__header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mobile-sort-sheet__title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
}

.mobile-sort-sheet__current {
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.mobile-sort-sheet__options {
  flex: 0 1 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  margin: -4px;
}

.mobile-sort-option {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 46px;
  flex: none;
  padding: .65rem 1rem;
  border: 1px solid color-mix(in srgb, var(--border-soft) 86%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--surface-card-strong) 92%, transparent);
  color: var(--text-secondary);
  text-align: left;
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--surface-card-strong) 28%, transparent);
}

@media (hover: hover) {
  .mobile-sort-option:hover {
    border-color: var(--border-accent);
    background: var(--surface-soft-hover);
  }
}

.mobile-sort-option.is-active {
  border-color: color-mix(in srgb, var(--accent) 28%, var(--border-accent));
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent) 10%, var(--surface-card-strong)) 0%,
    color-mix(in srgb, var(--accent-soft) 68%, var(--surface-elevated)) 100%
  );
  color: var(--text-accent);
  box-shadow:
    0 10px 22px color-mix(in srgb, var(--accent-soft) 46%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--surface-card-strong) 18%, transparent);
}

.mobile-sort-option__label {
  min-width: 0;
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.35;
}

.mobile-sort-option__check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.15rem;
  height: 1.15rem;
}

.disk-action-footer {
  display: flex;
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
}

.disk-action-footer > .disk-dialog-button {
  flex: 1 1 0;
  min-width: 0;
}

@media (max-width: 640px) {
  .disk-action-footer { gap: 10px; }
  .disk-action-footer > .disk-dialog-button {
    padding-inline: 8px;
    font-size: .875rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
}

.disk-dialog-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 5.5rem;
  min-height: 2.2rem;
  padding: 0.42rem 0.78rem;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--surface-card-muted);
  color: var(--text-primary);
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1;
}

.disk-dialog-button:disabled,
.disk-dialog-button:disabled:hover {
  transform: none;
  cursor: not-allowed;
  box-shadow: none;
}

@media (hover: hover) {
  .disk-dialog-button--ghost:hover {
    border-color: var(--border-accent);
    background: var(--surface-soft-hover);
  }
}

.disk-dialog-button--ghost-danger {
  border-color: var(--disk-delete-ghost-border);
  background: linear-gradient(
    180deg,
    var(--disk-delete-ghost-surface-top) 0%,
    var(--disk-delete-ghost-surface-bottom) 100%
  );
  color: var(--disk-delete-ghost-text);
  box-shadow: inset 0 1px 0 color-mix(in srgb, white 52%, transparent);
}

@media (hover: hover) {
  .disk-dialog-button--ghost-danger:hover {
    border-color: var(--disk-delete-ghost-border-hover);
    background: linear-gradient(
      180deg,
      var(--disk-delete-ghost-surface-top-hover) 0%,
      var(--disk-delete-ghost-surface-bottom-hover) 100%
    );
    color: var(--disk-delete-ghost-text-hover);
    box-shadow:
      0 10px 20px color-mix(in srgb, var(--danger) 10%, transparent),
      inset 0 1px 0 color-mix(in srgb, white 60%, transparent);
  }
}

.disk-dialog-button--accent {
  border-color: color-mix(in srgb, var(--accent-strong) 34%, var(--border-accent));
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--accent) 14%, var(--surface-card-strong)) 0%,
    color-mix(in srgb, var(--accent) 10%, var(--surface-accent-strong)) 100%
  );
  color: var(--text-accent);
  box-shadow: 0 12px 22px color-mix(in srgb, var(--accent-soft) 90%, transparent);
}

@media (hover: hover) {
  .disk-dialog-button--accent:hover {
    border-color: color-mix(in srgb, var(--accent-strong) 52%, var(--border-accent));
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--accent) 20%, var(--surface-card-strong)) 0%,
      color-mix(in srgb, var(--accent) 14%, var(--surface-soft-hover)) 100%
    );
  }
}

.disk-dialog-button--accent:disabled,
.disk-dialog-button--accent:disabled:hover {
  border-color: color-mix(in srgb, var(--accent) 16%, var(--border-soft));
  background: color-mix(in srgb, var(--accent) 7%, var(--surface-card-muted));
  color: color-mix(in srgb, var(--accent-strong) 62%, var(--text-muted));
}

.disk-dialog-button--danger {
  border-color: var(--disk-delete-solid-border);
  background: linear-gradient(
    180deg,
    var(--disk-delete-solid-surface-top) 0%,
    var(--disk-delete-solid-surface-bottom) 100%
  );
  color: var(--disk-delete-solid-text);
  box-shadow:
    var(--disk-delete-solid-shadow),
    inset 0 1px 0 color-mix(in srgb, white 28%, transparent);
}

@media (hover: hover) {
  .disk-dialog-button--danger:hover {
    border-color: color-mix(
      in srgb,
      var(--disk-delete-solid-surface-bottom-hover) 82%,
      var(--disk-delete-solid-surface-top-hover)
    );
    background: linear-gradient(
      180deg,
      var(--disk-delete-solid-surface-top-hover) 0%,
      var(--disk-delete-solid-surface-bottom-hover) 100%
    );
    box-shadow:
      var(--disk-delete-solid-shadow-hover),
      inset 0 1px 0 color-mix(in srgb, white 36%, transparent);
  }
}

.disk-dialog-button--danger:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 3px var(--disk-delete-focus-ring),
    var(--disk-delete-solid-shadow),
    inset 0 1px 0 color-mix(in srgb, white 28%, transparent);
}

.disk-dialog-button--ghost-danger:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 3px var(--disk-delete-focus-ring),
    0 10px 20px color-mix(in srgb, var(--danger) 10%, transparent),
    inset 0 1px 0 color-mix(in srgb, white 60%, transparent);
}

:deep(.upload-dialog__input .el-input__wrapper) {
  min-height: 2.7rem;
  padding: 0 11px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface-card-muted) 86%, transparent);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--border-soft) 82%, transparent) inset;
}

@media (hover: hover) {
  :deep(.upload-dialog__input .el-input__wrapper:hover) {
    box-shadow: 0 0 0 1px var(--border-accent) inset;
  }
}

:deep(.upload-dialog__input .el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px var(--border-accent) inset,
    0 0 0 4px color-mix(in srgb, var(--accent-soft) 88%, transparent);
}

:deep(.upload-dialog__input .el-input__inner) {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text-primary);
}

:deep(.upload-demo--simple .el-upload) {
  width: 100%;
}

:deep(.upload-demo--simple .el-upload-dragger) {
  width: 100%;
  min-height: 9.5rem;
  padding: 18px 14px;
  border-radius: 12px;
  border: 1px dashed color-mix(in srgb, var(--border-accent) 68%, var(--border-soft));
  background: transparent;
}

@media (hover: hover) {
  :deep(.upload-demo--simple .el-upload-dragger:hover) {
    border-color: var(--border-accent);
    background: color-mix(in srgb, var(--accent) 4%, transparent);
  }
}

:deep(.upload-demo--simple .el-icon--upload) {
  margin-bottom: 8px;
  color: var(--text-accent);
}

:deep(.upload-demo--simple .el-icon--upload svg) {
  display: block;
  width: 100%;
  height: 100%;
}

:deep(.upload-demo--simple .el-upload__text) {
  color: var(--text-primary);
  font-size: 0.9rem;
  font-weight: 700;
}

:deep(.upload-demo--simple .el-upload-list__item) {
  padding-left: 4px;
  padding-right: 4px;
  border-radius: 10px;
  background: transparent;
  border: 0;
  box-shadow: none;
}

:deep(.upload-demo--simple .el-upload-list) {
  margin-top: 10px;
}

:deep(.upload-progress .el-progress-bar__outer) {
  background: color-mix(in srgb, var(--surface-soft) 90%, transparent);
}

:deep(.upload-progress .el-progress-bar__inner) {
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--accent) 86%, transparent) 0%,
    color-mix(in srgb, var(--accent-strong) 100%, transparent) 100%
  );
}

:deep(.upload-progress .el-progress__text) {
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  font-weight: 700;
}

.upload-dialog-button.disk-dialog-button--accent {
  background: var(--upload-accent-surface);
}

@media (hover: hover) {
  .upload-dialog-button.disk-dialog-button--accent:hover {
    background: var(--upload-accent-surface-hover);
  }
}

.upload-dialog-button.disk-dialog-button--accent:disabled,
.upload-dialog-button.disk-dialog-button--accent:disabled:hover {
  background: var(--upload-accent-surface-disabled);
}

/* Mobile upload controls keep their 44px targets around smaller faces. */
@media (max-width: 767px), (any-pointer: coarse) {
  .upload-dialog__shell { gap: 10px; }
  .disk-simple-card--upload { gap: 8px; }

  .upload-switcher { --switch-gap: 2px; }
  .upload-switcher__option {
    min-width: 4.5rem;
    margin-block: -5px;
    padding-inline: .7rem;
    font-size: .8rem;
    border-block: 5px solid transparent;
    background-clip: padding-box;
  }

  .upload-actions {
    gap: 2px;
    margin-inline-end: -4px;
  }

  .upload-actions > .disk-dialog-button {
    margin: 0;
    padding: 0 1rem;
    font-size: .8125rem;
    line-height: 1.25;
    box-shadow: inset 0 0 0 1px var(--border-strong);
  }
  /* Keep the hit area transparent through hover and disabled background changes. */
  .upload-dialog__shell .upload-actions > .disk-dialog-button:is(:enabled, :disabled) {
    border: 4px solid transparent;
    background-clip: padding-box;
  }
  .upload-actions > .upload-dialog-button {
    box-shadow: inset 0 0 0 1px var(--border-accent);
  }
  .upload-actions > .notes-submit {
    padding-inline: 28px;
  }
  .upload-actions > .disk-dialog-button:disabled {
    box-shadow: inset 0 0 0 1px var(--border-soft);
  }
}

:deep(.disk-action-input .el-input__wrapper) {
  min-height: 2.7rem;
  padding: 0 11px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface-card-muted) 94%, transparent);
  box-shadow: 0 0 0 1px var(--border-soft) inset;
}

@media (hover: hover) {
  :deep(.disk-action-input .el-input__wrapper:hover) {
    box-shadow: 0 0 0 1px var(--border-accent) inset;
  }
}

:deep(.disk-action-input .el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px var(--border-accent) inset,
    0 0 0 4px color-mix(in srgb, var(--accent-soft) 90%, transparent);
}

:deep(.disk-action-input .el-input__inner) {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text-primary);
}

@media (max-width: 991px) {
  div.content-field.file-disk-page {
    margin-top: 6px;
    padding: 10px;
  }

  .disk-toolbar {
    flex-wrap: nowrap;
    margin-bottom: 6px;
    gap: 6px;
    padding-inline: 5px 11px;
  }

  .mobile-sort-trigger {
    display: inline-flex;
  }

  .entry-row--header {
    display: none;
  }

  .entry-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: "name actions";
    gap: 4px 8px;
    align-items: center;
    padding: 6px 10px;
  }

  .entry-card--file .entry-row {
    grid-template-areas: "name actions" "created actions" "updated actions";
    padding-bottom: 10px;
  }

  .entry-name { grid-area: name; }
  .entry-actions { grid-area: actions; gap: 2px; }
  .entry-meta--created { grid-area: created; }
  .entry-meta--updated { grid-area: updated; }
  .entry-card--directory .entry-meta { display: none; }

  .entry-meta {
    display: flex;
    flex-direction: row;
    align-items: baseline;
    gap: 6px;
    font-size: .77rem;
  }

  .entry-meta__label {
    display: block;
    flex: none;
    min-width: 4.2em;
    color: var(--text-secondary);
    letter-spacing: 0;
    font-weight: 500;
  }
}

@media (max-width: 575px) {
  .entry-card--file .entry-row {
    grid-template-areas: "name name" "created actions" "updated actions";
    gap: 2px 6px;
    padding: 4px 10px 8px;
  }
  .entry-card--file .entry-name__text {
    white-space: normal;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .entry-meta__label { min-width: 3em; }
  .entry-meta__value { font-size: .75rem; white-space: normal; overflow-wrap: anywhere; }
}

@media (max-width: 379px) {
  .entry-meta { flex-wrap: wrap; row-gap: 0; }
  .entry-meta__label { font-size: .7rem; }
  .entry-actions { gap: 0; }
  .entry-meta__value { font-size: .73rem; }
}

@media (max-width: 359px) {
  .entry-meta { flex-direction: column; gap: 0; }
}

@media (any-pointer: coarse) and (min-width: 992px) {
  div.content-field.file-disk-page { --entry-actions-width: 9rem; }
}

@media (max-width: 768px) {
  .login-reminder-field :deep(.card) {
    width: min(100%, 32rem);
  }
}

@media (max-width: 640px) {
  .desktop-parent-action {
    display: none;
  }

  .mobile-parent-action {
    display: inline-flex;
  }

  .disk-toolbar { gap: 4px; }
  .breadcrumb-wrapper { flex: 1 1 0; gap: 2px; }
  .breadcrumb-item-text { font-size: .88rem; padding-inline: 4px; }

  .entry-name__text {
    font-size: 0.9rem;
  }

  .entry-type-badge {
    min-width: 2.55rem;
    font-size: 0.62rem;
  }
}

@media (max-width: 480px) {
  div.content-field.file-disk-page {
    margin-top: 4px;
    padding: 8px;
  }
}

@media (max-width: 379px) {
  .disk-toolbar { padding-inline-start: 2px; }
  .page-actions { gap: 0; }
}

.selecting .entry-card--file .entry-row { position: relative; user-select: none; }
.selecting .entry-card--file .entry-name::after { content: ''; position: absolute; inset: 0; }
@media (min-width: 992px) {
  .selecting .entry-row { grid-template-columns: minmax(0, 1.8fr) var(--entry-meta-width) var(--entry-meta-width); }
}
.entry-card.located .entry-row { background: var(--surface-accent); }
.entry-card.located {
  border-radius: 12px;
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  background: var(--surface-accent);
}

@media (max-width: 991px) {
  .disk-toolbar { flex-wrap: wrap; }
  .breadcrumb-wrapper { flex-basis: 100%; }
  .page-actions {
    width: 100%;
    justify-content: safe flex-end;
    overflow-x: auto;
  }
}

@media (max-width: 340px) {
  .disk-simple-card__header {
    gap: 8px;
    flex-wrap: wrap;
  }
}

@media (max-width: 300px) {
  .disk-simple-card__icon {
    width: 2.5rem;
    height: 2.5rem;
  }
}

.skeleton-heading {
  min-height: 33px;
  font-size: .86rem;
  color: var(--text-secondary);
}
.skeleton-row i {
  display: block;
  width: 72%;
  height: .72rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text-secondary) 12%, transparent);
}
.skeleton-row .entry-actions i { width: 32px; height: 32px; }
.skeleton-row .entry-meta { min-height: 1.2rem; align-items: center; }
.skeleton-row .entry-name { min-height: 32px; }
.entry-card:nth-child(odd) .skeleton-row .entry-name i { width: 52%; }

@media (any-pointer: coarse), (max-width: 767px) {
  .skeleton-row .entry-name, .skeleton-row .entry-actions { min-height: 44px; }
  .skeleton-row .entry-actions i {
    width: 34px;
    height: 34px;
    margin-inline: 5px;
  }
}
@media (max-width: 991px) {
  .skeleton-heading {
    display: block;
    min-height: 0;
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    overflow: hidden;
  }
}
@media (max-width: 359px) {
  .skeleton-row .entry-meta { min-height: 2.2rem; justify-content: center; align-items: flex-start; }
}

/* Empty directory upload action */
.directory-empty-upload {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  gap: 0.4rem;

  width: auto;
  min-width: 0;
  max-width: 100%;
  min-height: 2.15rem;

  margin-top: 4px;
  padding: 0.44rem 0.78rem;

  border: 1px solid color-mix(
    in srgb,
    var(--accent-strong) 22%,
    var(--border-accent)
  );
  border-radius: 999px;

  background: color-mix(
    in srgb,
    var(--accent) 7%,
    var(--surface-card-strong)
  );
  color: var(--text-accent);

  box-shadow: 0 1px 3px color-mix(
    in srgb,
    var(--accent-soft) 26%,
    transparent
  );

  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.35;

  text-align: center;
  white-space: normal;
  cursor: pointer;

  -webkit-tap-highlight-color: transparent;
}

.directory-empty-upload span {
  min-width: 0;
}

.directory-empty-upload svg {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
}

/* Hover feedback: desktop */
@media (hover: hover) and (pointer: fine) {
  .directory-empty-upload:hover {
    border-color: color-mix(
      in srgb,
      var(--accent-strong) 42%,
      var(--border-accent)
    );

    background: color-mix(
      in srgb,
      var(--accent) 11%,
      var(--surface-soft-hover)
    );

    box-shadow: 0 4px 10px color-mix(
      in srgb,
      var(--accent-soft) 34%,
      transparent
    );
  }
}

/* Press feedback */
.directory-empty-upload:active {
  box-shadow: 0 1px 2px color-mix(
    in srgb,
    var(--accent-soft) 24%,
    transparent
  );
}

/* Keyboard accessibility */
.directory-empty-upload:focus-visible {
  outline: none;

  box-shadow:
    0 0 0 3px color-mix(
      in srgb,
      var(--accent-soft) 75%,
      transparent
    ),
    0 2px 6px color-mix(
      in srgb,
      var(--accent-soft) 28%,
      transparent
    );
}

/* Mobile: keep the button compact instead of stretching across a row */
@media (max-width: 640px) {
  .directory-empty-upload {
    align-self: center;

    width: auto;
    max-width: 100%;
    min-height: 2.05rem;

    padding: 0.4rem 0.7rem;
    gap: 0.38rem;

    font-size: 0.76rem;
  }
}

.disk-dialog-button:disabled,
.disk-modal__close:disabled,
.upload-switcher__option:disabled {
  opacity: .58;
}

:deep(.upload-progress .el-progress-bar__inner),
:deep(.upload-demo--simple .el-upload-list__item) {
  transition: none;
}

:deep(.upload-demo--simple .el-upload-dragger.is-dragover) {
  border-color: var(--accent-strong);
  background: var(--surface-accent);
}

@media (any-pointer: coarse) {
  :deep(.upload-demo--simple .el-upload-list__item) { min-height: 44px; display: flex; align-items: center; }
  :deep(.upload-demo--simple .el-upload-list__item .el-icon--close) {
    display: inline-flex;
    width: 44px;
    height: 44px;
    right: 0;
  }
  :deep(.upload-demo--simple .el-upload-list__item-status-label) { display: none; }
  :deep(.upload-demo--simple .el-upload-list__item-info) { width: calc(100% - 44px); }
}
</style>

<style>
body.disk-modal-open {
  overflow: hidden;
}

.el-overlay.mobile-sort-mask {
  background: transparent !important;
  overflow: hidden;
  --sheet-time: var(--dur-panel);
  transition: opacity var(--sheet-time) var(--ease-out);
}
.el-overlay.mobile-sort-mask.el-drawer-fade-leave-active { --sheet-time: var(--dur-close); }
.el-overlay.mobile-sort-mask.el-drawer-fade-enter-from,
.el-overlay.mobile-sort-mask.el-drawer-fade-leave-to {
  opacity: var(--start-opacity);
}
.el-overlay.mobile-sort-mask .el-drawer {
  z-index: 1;
  background: var(--surface-elevated);
  transform-origin: bottom;
  border-radius: 22px 22px 0 0;
  transition: transform var(--sheet-time) var(--ease-out);
}
.el-overlay.mobile-sort-mask.el-drawer-fade-enter-from .btt,
.el-overlay.mobile-sort-mask.el-drawer-fade-leave-to .btt {
  transform: var(--panel-from);
}
.el-overlay.mobile-sort-mask .el-drawer__body {
  flex: none;
  padding: 0;
  overflow: hidden;
}

.disk-modal {
  position: fixed;
  inset: 0;
  z-index: 2100;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 8vh 16px max(20px, env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
  isolation: isolate;
}

/* The gradient lives here. The fading root applies the blur in motion.css. */
.el-overlay.mobile-sort-mask::before,
.disk-modal__backdrop {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--modal-backdrop);
  pointer-events: none;
}

.disk-modal__panel {
  position: relative;
  z-index: 1;
  width: min(92vw, 540px);
  border: 1px solid color-mix(in srgb, var(--border-soft) 92%, transparent);
  max-height: 84vh;
  max-height: 84dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: color-mix(in srgb, var(--surface-card-strong) 96%, transparent);
}

.disk-modal__panel.upload-dialog {
  width: min(92vw, 28rem);
  border-radius: 20px;
  box-shadow:
    var(--shadow-medium),
    inset 0 1px 0 color-mix(in srgb, var(--surface-card-strong) 22%, transparent);
}

.disk-modal__panel.disk-action-dialog {
  border-radius: 16px;
  box-shadow:
    var(--shadow-soft),
    inset 0 1px 0 color-mix(in srgb, var(--surface-card-strong) 22%, transparent);
}

:root[data-theme-mode='dark'] .disk-action-dialog--delete {
  --disk-delete-ghost-border: color-mix(in srgb, var(--danger) 30%, var(--border-strong));
  --disk-delete-ghost-border-hover: color-mix(in srgb, var(--danger) 46%, var(--border-strong));
  --disk-delete-ghost-surface-top: color-mix(in srgb, var(--danger) 15%, var(--surface-card-strong));
  --disk-delete-ghost-surface-bottom: color-mix(in srgb, var(--danger) 12%, var(--surface-card-muted));
  --disk-delete-ghost-surface-top-hover: color-mix(in srgb, var(--danger) 19%, var(--surface-card-strong));
  --disk-delete-ghost-surface-bottom-hover: color-mix(in srgb, var(--danger) 15%, var(--surface-card-muted));
  --disk-delete-solid-border: color-mix(in srgb, var(--danger) 74%, white);
  --disk-delete-solid-surface-top: color-mix(in srgb, var(--danger) 72%, white);
  --disk-delete-solid-surface-bottom: color-mix(in srgb, var(--danger) 90%, white);
  --disk-delete-solid-surface-top-hover: color-mix(in srgb, var(--danger) 66%, white);
  --disk-delete-solid-surface-bottom-hover: color-mix(in srgb, var(--danger) 84%, white);
  --disk-delete-solid-shadow: 0 18px 32px color-mix(in srgb, var(--danger) 20%, transparent);
  --disk-delete-solid-shadow-hover: 0 20px 36px color-mix(in srgb, var(--danger) 24%, transparent);
  --disk-delete-focus-ring: color-mix(in srgb, var(--danger) 26%, transparent);
}

.disk-action-dialog--rename {
  width: min(92vw, 320px);
}

.disk-action-dialog--delete {
  width: min(92vw, 288px);
  --disk-delete-ghost-border: color-mix(in srgb, var(--danger) 24%, var(--border-strong));
  --disk-delete-ghost-border-hover: color-mix(in srgb, var(--danger) 40%, var(--border-strong));
  --disk-delete-ghost-surface-top: color-mix(in srgb, var(--danger) 7%, var(--surface-card-strong));
  --disk-delete-ghost-surface-bottom: color-mix(in srgb, var(--danger) 5%, var(--surface-card-muted));
  --disk-delete-ghost-surface-top-hover: color-mix(in srgb, var(--danger) 11%, var(--surface-card-strong));
  --disk-delete-ghost-surface-bottom-hover: color-mix(in srgb, var(--danger) 9%, var(--surface-card-muted));
  --disk-delete-ghost-text: color-mix(in srgb, var(--danger) 78%, var(--text-primary));
  --disk-delete-ghost-text-hover: color-mix(in srgb, var(--danger) 88%, var(--text-primary));
  --disk-delete-solid-border: color-mix(in srgb, var(--danger) 62%, var(--text-primary));
  --disk-delete-solid-surface-top: color-mix(in srgb, var(--danger) 78%, white);
  --disk-delete-solid-surface-bottom: var(--danger);
  --disk-delete-solid-surface-top-hover: color-mix(in srgb, var(--danger) 72%, white);
  --disk-delete-solid-surface-bottom-hover: color-mix(in srgb, var(--danger) 86%, var(--text-primary));
  --disk-delete-solid-text: var(--accent-contrast);
  --disk-delete-solid-shadow: 0 14px 26px color-mix(in srgb, var(--danger) 22%, transparent);
  --disk-delete-solid-shadow-hover: 0 16px 30px color-mix(in srgb, var(--danger) 28%, transparent);
  --disk-delete-focus-ring: color-mix(in srgb, var(--danger) 22%, transparent);
}

.disk-modal__header,
.disk-modal__body,
.disk-modal__footer {
  position: relative;
  z-index: 1;
}

.disk-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.disk-modal__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--text-primary);
}

.disk-modal__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.15rem;
  height: 2.15rem;
  border: 1px solid color-mix(in srgb, var(--border-soft) 82%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface-card-muted) 94%, transparent);
  color: var(--text-secondary);
}

@media (hover: hover) {
  .disk-modal__close:hover {
    border-color: var(--border-accent);
    background: color-mix(in srgb, var(--accent) 8%, var(--surface-soft-hover));
    color: var(--text-primary);
    box-shadow: 0 10px 20px color-mix(in srgb, var(--accent-soft) 26%, transparent);
  }
}

.disk-modal__close:focus {
  outline: none;
}

.disk-modal__close:focus-visible {
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--accent-soft) 84%, transparent),
    0 10px 20px color-mix(in srgb, var(--accent-soft) 22%, transparent);
}

.upload-dialog__header {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--surface-card-strong);
  padding: 14px 16px 6px;
}

.upload-dialog__body {
  padding: 6px 16px 16px;
}

.disk-action-dialog__body {
  padding: 12px 12px 4px;
}

.disk-action-dialog__footer {
  padding: 8px 12px 12px;
}

/* Vue waits on the real root opacity transition, even when durations are zero. */
.disk-modal-pop-enter-active { transition: opacity var(--dur-panel) var(--ease-out); }
.disk-modal-pop-leave-active { transition: opacity var(--dur-close) var(--ease-in); }
.disk-modal-pop-enter-active .disk-modal__panel { transition: transform var(--dur-panel) var(--ease-out); }
.disk-modal-pop-leave-active .disk-modal__panel {
  transition: transform var(--dur-close) var(--ease-in);
  pointer-events: none;
}
.disk-modal-pop-enter-from,
.disk-modal-pop-leave-to { opacity: var(--start-opacity); }
.disk-modal-pop-enter-from .disk-modal__panel,
.disk-modal-pop-leave-to .disk-modal__panel { transform: var(--panel-from); }

@media (max-width: 640px) {
  .disk-action-dialog--rename,
  .disk-action-dialog--delete {
    width: min(92vw, 28rem);
  }
}

@media (max-width: 480px) {
  .disk-modal {
    padding: 8vh 8px max(16px, env(safe-area-inset-bottom));
  }
}

@media (max-width: 767px), (any-pointer: coarse) {
  .upload-dialog__header { padding: 6px 8px 0 14px; }
  .upload-dialog__body { padding: 4px 14px 10px; }
  .upload-dialog__header .disk-modal__close {
    border: 6px solid transparent;
    background-clip: padding-box;
    box-shadow: inset 0 0 0 1px var(--border-soft);
  }
  .upload-dialog__header .disk-modal__close svg {
    width: 16px;
    height: 16px;
  }
}
</style>
