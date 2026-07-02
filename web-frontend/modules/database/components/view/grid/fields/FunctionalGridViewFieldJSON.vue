<template>
  <div class="grid-view__cell grid-field-json__cell">
    <div class="grid-field-json">
      {{ formattedValue }}
    </div>
  </div>
</template>

<script>
import { formatJsonPreview } from '@baserow/modules/database/utils/jsonField'

export default {
  name: 'FunctionalGridViewFieldJSON',
  props: {
    value: {
      required: false,
      default: null,
      validator: () => true,
    },
  },
  computed: {
    formattedValue() {
      return formatJsonPreview(this.value)
    },
  },
}
</script>
