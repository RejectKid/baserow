<template>
  <svg ref="overlay" class="workflow-goto-connectors">
    <g
      v-for="connector in connectors"
      :key="connector.id"
      class="workflow-goto-connectors__line"
      :class="{
        'workflow-goto-connectors__line--active': connector.active,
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
import { isValidGotoDestination } from '@baserow/modules/automation/utils/gotoNode'

// Backend node type of the "Go to node".
const GOTO_NODE_TYPE = 'goto_node'

const props = defineProps({
  // Currently selected node id, used to highlight the related jump.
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
 * Whether a jump from `gotoNode` to `destinationNode` is still valid, mirroring
 * the backend rule (see `validate_goto_destination`). The store is reconciled
 * after a move, but this also guards against a stale id being drawn during the
 * brief window before that reconciliation runs.
 */
const jumpIsValid = (gotoNode, destinationNode) =>
  isValidGotoDestination({
    gotoNode,
    destinationNode,
    ancestorsOf: (node) =>
      store.getters['automationWorkflowNode/getAncestors'](
        workflow.value,
        node
      ),
    previousNodesOf: (node) =>
      store.getters['automationWorkflowNode/getPreviousNodes'](
        workflow.value,
        node
      ),
    isTrigger: (node) => $registry.get('node', node.type).isTrigger,
  })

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

  const gotoNodes = store.getters['automationWorkflowNode/getNodes'](
    workflow.value
  ).filter(
    (node) =>
      node.type === GOTO_NODE_TYPE && node.service?.destination_node_id != null
  )

  // Gather the measured geometry of every resolvable jump first.
  const jumps = []
  for (const node of gotoNodes) {
    const destinationId = node.service.destination_node_id
    const destinationNode = store.getters['automationWorkflowNode/findById'](
      workflow.value,
      destinationId
    )
    if (!destinationNode) {
      continue
    }
    // Only draw while the jump is still valid (same level, still a backward
    // jump). The store is reconciled after a move, but re-checking here also
    // avoids drawing a stale link during the brief window before that runs.
    if (!jumpIsValid(node, destinationNode)) {
      continue
    }
    const sourceElement = getNodeElement(node.id)
    const destinationElement = getNodeElement(destinationId)
    // An endpoint may be absent from the DOM (e.g. inside a collapsed
    // container) — skip rather than draw a dangling line.
    if (!sourceElement || !destinationElement) {
      continue
    }
    const source = measure(sourceElement, overlayRect, zoom)
    const destination = measure(destinationElement, overlayRect, zoom)
    jumps.push({ node, destinationId, source, destination })
  }

  const lanes = assignLanes(
    jumps.map(({ node, source, destination }) => ({
      id: node.id,
      top: Math.min(source.midY, destination.midY),
      bottom: Math.max(source.midY, destination.midY),
    }))
  )

  connectors.value = jumps.map(
    ({ node, destinationId, source, destination }) => {
      const lane = lanes.get(node.id) || 0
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
        id: node.id,
        d,
        arrowPoints: arrowPoints(arrow.x, arrow.y),
        active:
          node.id === props.selectedNodeId ||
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
