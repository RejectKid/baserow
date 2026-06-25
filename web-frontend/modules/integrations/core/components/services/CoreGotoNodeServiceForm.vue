<template>
  <form @submit.prevent @keydown.enter.prevent>
    <FormGroup
      small-label
      :label="$t('coreGotoNodeServiceForm.conditionLabel')"
      required
      class="margin-bottom-2"
    >
      <p class="margin-top-0 margin-bottom-1">
        {{ $t('coreGotoNodeServiceForm.conditionDescription') }}
      </p>
      <InjectedFormulaInput
        v-model="values.condition"
        :placeholder="$t('coreGotoNodeServiceForm.conditionPlaceholder')"
      />
    </FormGroup>
    <FormGroup
      small-label
      :label="$t('coreGotoNodeServiceForm.destinationLabel')"
      required
    >
      <p class="margin-top-0 margin-bottom-1">
        {{ $t('coreGotoNodeServiceForm.destinationDescription') }}
      </p>
      <Dropdown
        v-model="values.destination_node_id"
        :placeholder="$t('coreGotoNodeServiceForm.destinationPlaceholder')"
      >
        <DropdownItem
          v-for="destination in destinationNodes"
          :key="destination.id"
          :name="getNodeName(destination)"
          :value="destination.id"
        />
      </Dropdown>
    </FormGroup>
  </form>
</template>

<script>
import form from '@baserow/modules/core/mixins/form'
import InjectedFormulaInput from '@baserow/modules/core/components/formula/InjectedFormulaInput'

export default {
  name: 'CoreGotoNodeServiceForm',
  components: { InjectedFormulaInput },
  mixins: [form],
  inject: ['applicationContext'],
  props: {
    service: {
      type: Object,
      required: false,
      default: null,
    },
  },
  data() {
    return {
      allowedValues: ['condition', 'destination_node_id'],
      values: {
        condition: {},
        destination_node_id: null,
      },
    }
  },
  computed: {
    currentNode() {
      return this.applicationContext.node
    },
    workflow() {
      return this.applicationContext.workflow
    },
    currentLevel() {
      return this.getLevel(this.currentNode)
    },
    /**
     * The eligible destination nodes are the non-trigger nodes of the same
     * workflow which are at the same level (i.e. share the same container/parent
     * nodes) as the current "Go to node", excluding the Go to node itself.
     */
    destinationNodes() {
      const nodes = this.$store.getters['automationWorkflowNode/getNodes'](
        this.workflow
      )
      const currentLevel = this.currentLevel
      return nodes.filter((node) => {
        if (node.id === this.currentNode.id) {
          return false
        }
        const nodeType = this.$registry.get('node', node.type)
        if (nodeType.isTrigger) {
          return false
        }
        return this.sameLevel(this.getLevel(node), currentLevel)
      })
    },
  },
  methods: {
    getLevel(node) {
      const ancestors = this.$store.getters[
        'automationWorkflowNode/getAncestors'
      ](this.workflow, node)
      return ancestors.map((ancestor) => ancestor.id).sort((a, b) => a - b)
    },
    sameLevel(levelA, levelB) {
      return (
        levelA.length === levelB.length &&
        levelA.every((id, index) => id === levelB[index])
      )
    },
    getNodeName(node) {
      const nodeType = this.$registry.get('node', node.type)
      return node.label || nodeType.getDefaultLabel({ node })
    },
  },
}
</script>
