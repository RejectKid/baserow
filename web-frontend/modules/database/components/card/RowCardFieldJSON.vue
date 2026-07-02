<template>
  <div class="card-text">
    {{ formattedValue }}
  </div>
</template>

<script>
import { formatJsonPreview } from '@baserow/modules/database/utils/jsonField'

export default {
  name: 'RowCardFieldJSON',
  height: 16,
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
