<template>
  <svg ref="overlay" class="workflow-node-connectors">
    <g
      v-for="connector in connectors"
      :key="connector.id"
      class="workflow-node-connectors__line"
      :class="{
        'workflow-node-connectors__line--active': connector.active,
      }"
    >
      <path :d="connector.d" />
      <polygon :points="connector.arrowPoints" />
    </g>
  </svg>
</template>

<script setup>
import { ref, inject, onMounted, onBeforeUnmount, watch } from 'vue'
import { useStore } from 'vuex'
import { useNuxtApp } from '#app'
import { useVueFlow } from '@vue-flow/core'
import {
  assignLanes,
  buildGotoPath,
  arrowPoints,
  gutterXForLane,
} from '@baserow/modules/automation/utils/gotoConnectorGeometry'

const props = defineProps({
  // Currently selected node id, used to highlight the related connector.
  selectedNodeId: {
    type: Number,
    default: null,
  },
  // Bumped by the editor whenever the graph/nodes change, so we recompute.
  updateKey: {
    type: [Number, String],
    default: 0,
  },
})

const store = useStore()
const { $registry } = useNuxtApp()
const workflow = inject('workflow')
const { viewport } = useVueFlow()

const overlay = ref(null)
const connectors = ref([])

let frame = null
let resizeObserver = null

/**
 * Returns the rendered card element for a node id, scoped to this overlay's
 * container so we never reach into another workflow on the page.
 */
const getNodeElement = (nodeId) =>
  overlay.value?.parentElement?.querySelector(`[data-node-id="${nodeId}"]`)

/**
 * Measures an element relative to the overlay's top-left, undoing the canvas
 * zoom so the result is in the same unscaled units the SVG draws in.
 */
const measure = (element, overlayRect, zoom) => {
  const rect = element.getBoundingClientRect()
  const left = (rect.left - overlayRect.left) / zoom
  const top = (rect.top - overlayRect.top) / zoom
  const height = rect.height / zoom
  return { left, midY: top + height / 2 }
}

const recompute = () => {
  const svg = overlay.value
  if (!svg || !workflow.value) {
    connectors.value = []
    return
  }

  const zoom = viewport.value?.zoom || 1
  const overlayRect = svg.getBoundingClientRect()

  const nodes = store.getters['automationWorkflowNode/getNodes'](workflow.value)

  // Ask every node type for the connectors it wants to draw, then gather the
  // measured geometry of each resolvable link. The overlay itself is agnostic
  // about which node types link to others — the node type decides (see
  // `NodeType.getConnections`).
  const jumps = []
  for (const node of nodes) {
    const nodeType = $registry.get('node', node.type)
    const connections = nodeType.getConnections({
      workflow: workflow.value,
      node,
    })
    for (const { destinationNodeId } of connections) {
      const sourceElement = getNodeElement(node.id)
      const destinationElement = getNodeElement(destinationNodeId)
      // An endpoint may be absent from the DOM (e.g. inside a collapsed
      // container) — skip rather than draw a dangling line.
      if (!sourceElement || !destinationElement) {
        continue
      }
      const source = measure(sourceElement, overlayRect, zoom)
      const destination = measure(destinationElement, overlayRect, zoom)
      jumps.push({
        id: `${node.id}-${destinationNodeId}`,
        sourceId: node.id,
        destinationId: destinationNodeId,
        source,
        destination,
      })
    }
  }

  const lanes = assignLanes(
    jumps.map(({ id, source, destination }) => ({
      id,
      top: Math.min(source.midY, destination.midY),
      bottom: Math.max(source.midY, destination.midY),
    }))
  )

  connectors.value = jumps.map(
    ({ id, sourceId, destinationId, source, destination }) => {
      const lane = lanes.get(id) || 0
      const columnLeft = Math.min(source.left, destination.left)
      const gutterX = gutterXForLane(columnLeft, lane)
      const { d, arrow } = buildGotoPath({
        sourceX: source.left,
        sourceY: source.midY,
        destX: destination.left,
        destY: destination.midY,
        gutterX,
      })
      return {
        id,
        d,
        arrowPoints: arrowPoints(arrow.x, arrow.y),
        active:
          sourceId === props.selectedNodeId ||
          destinationId === props.selectedNodeId,
      }
    }
  )
}

// Coalesce recomputes into a single animation frame: DOM measurements are only
// meaningful after the node tree has finished (re)laying out.
const scheduleRecompute = () => {
  if (frame) {
    return
  }
  frame = requestAnimationFrame(() => {
    frame = null
    recompute()
  })
}

watch(() => props.updateKey, scheduleRecompute)
watch(() => props.selectedNodeId, scheduleRecompute)

onMounted(() => {
  scheduleRecompute()
  const container = overlay.value?.parentElement
  if (container && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleRecompute)
    resizeObserver.observe(container)
  }
})

onBeforeUnmount(() => {
  if (frame) {
    cancelAnimationFrame(frame)
  }
  resizeObserver?.disconnect()
})
</script>
