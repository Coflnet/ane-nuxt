<template>
  <div class="flex items-start justify-between mb-3">
    <a
      class="min-w-0"
      :href="editHref"
    >
      <UiHeaderLabel :label="filter.name" />
      <UiFooterLabel
        class="break-words"
        :label="filter.marketplace || $t('flipSources.clear')"
        :xs="true"
      />
    </a>
    <div class="flex flex-row gap-x-1">
      <div class="flex items-center space-x-1">
        <UiTextButton
          :aria-label="$t('editFilter') + ' ' + filter.name"
          @on-click="goToEdit"
        >
          <UiIcon
            name="tabler:edit"
            :large="true"
          />
        </UiTextButton>
        <FiltersFilterCardDelete :item-id="filter.id" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FilterFace } from '~/types/FilterType'

const localePath = useLocalePath()
const filterStore = useFilterStore()

const props = defineProps<{ filter: FilterFace }>()

const editHref = computed(() => localePath(`/filters/create?id=${filterStore.getSimplifiedFilters[props.filter.id ?? '']![1]}`))

function goToEdit() {
  navigateTo(editHref.value)
}
</script>
