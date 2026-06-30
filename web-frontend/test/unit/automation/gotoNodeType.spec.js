import { CoreGotoNodeType } from '@baserow/modules/automation/nodeTypes'
import { CoreGotoNodeServiceType } from '@baserow/modules/integrations/core/serviceTypes'
import { TestApp } from '@baserow/test/helpers/testApp'

describe('CoreGotoNodeType', () => {
  test('getType is goto_node', () => {
    expect(CoreGotoNodeType.getType()).toBe('goto_node')
  })

  test('name comes from the i18n label', () => {
    const nodeType = new CoreGotoNodeType({
      app: { $i18n: { t: (key) => key } },
    })
    expect(nodeType.name).toBe('nodeType.gotoNodeLabel')
  })

  describe('getDefaultLabel', () => {
    const automation = { id: 1 }

    // An app stub where the destination node resolves to a node type whose
    // label is `destinationLabel`, and i18n interpolates the destination.
    const makeApp = ({
      destinationNode = null,
      destinationLabel = '',
    } = {}) => ({
      $i18n: {
        t: (key, values) => (values ? `${key}:${JSON.stringify(values)}` : key),
      },
      $store: {
        getters: {
          'automationWorkflow/getById': () => ({ id: 10 }),
          'automationWorkflowNode/findById': () => destinationNode,
        },
      },
      $registry: {
        get: () => ({
          getLabel: () => destinationLabel,
        }),
      },
    })

    test('falls back to the name when there is no destination', () => {
      const nodeType = new CoreGotoNodeType({ app: makeApp() })
      const node = { workflow: 10, service: {} }
      expect(nodeType.getDefaultLabel({ automation, node })).toBe(
        'nodeType.gotoNodeLabel'
      )
    })

    test('falls back to the name when the destination cannot be resolved', () => {
      const nodeType = new CoreGotoNodeType({
        app: makeApp({ destinationNode: null }),
      })
      const node = { workflow: 10, service: { destination_node_id: 5 } }
      expect(nodeType.getDefaultLabel({ automation, node })).toBe(
        'nodeType.gotoNodeLabel'
      )
    })

    test('appends the destination node label once a destination is set', () => {
      const nodeType = new CoreGotoNodeType({
        app: makeApp({
          destinationNode: { id: 5, type: 'create_row' },
          destinationLabel: 'List rows',
        }),
      })
      const node = { workflow: 10, service: { destination_node_id: 5 } }
      expect(nodeType.getDefaultLabel({ automation, node })).toBe(
        'nodeType.gotoNodeLabelWithDestination:{"destination":"List rows"}'
      )
    })
  })

  describe('registration', () => {
    let testApp = null

    beforeEach(() => {
      testApp = new TestApp()
    })

    afterEach(() => {
      testApp.afterEach()
    })

    test('the goto node type is registered', () => {
      const nodeType = testApp.store.$registry.get('node', 'goto_node')
      expect(nodeType.constructor.getType()).toBe('goto_node')
    })

    test('the goto service type is registered', () => {
      const serviceType = testApp.store.$registry.get('service', 'goto_node')
      expect(serviceType.constructor.getType()).toBe(
        CoreGotoNodeServiceType.getType()
      )
    })
  })
})
