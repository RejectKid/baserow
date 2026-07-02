<template>
  <div class="row-history-entry__field-content">
    <div v-if="hasBefore">
      <div class="row-history-entry__diff row-history-entry__diff--removed">
        {{ format(entry.before[fieldIdentifier]) }}
      </div>
    </div>
    <div v-if="hasAfter">
      <div class="row-history-entry__diff row-history-entry__diff--added">
        {{ format(entry.after[fieldIdentifier]) }}
      </div>
    </div>
  </div>
</template>

<script>
import { formatJsonPreview } from '@baserow/modules/database/utils/jsonField'

export default {
  name: 'RowHistoryFieldJSON',
  props: {
    entry: {
      type: Object,
      required: true,
    },
    fieldIdentifier: {
      type: String,
      required: true,
    },
    field: {
      type: Object,
      required: false,
      default: null,
    },
  },
  computed: {
    hasBefore() {
      return this.entry.before[this.fieldIdentifier] != null
    },
    hasAfter() {
      return this.entry.after[this.fieldIdentifier] != null
    },
  },
  methods: {
    format(value) {
      return formatJsonPreview(value)
    },
  },
}
</script>
