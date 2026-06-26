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
