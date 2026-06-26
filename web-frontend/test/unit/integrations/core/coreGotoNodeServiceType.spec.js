import { CoreGotoNodeServiceType } from '@baserow/modules/integrations/core/serviceTypes'

describe('CoreGotoNodeServiceType', () => {
  const makeServiceType = () =>
    new CoreGotoNodeServiceType({
      app: {
        $i18n: { t: (key) => key },
        $registry: { get: () => ({}) },
      },
    })

  test('getType is goto_node', () => {
    expect(CoreGotoNodeServiceType.getType()).toBe('goto_node')
  })

  test('icon is the long arrow up right icon', () => {
    expect(makeServiceType().icon).toBe('iconoir-long-arrow-up-right')
  })

  test('getErrorMessage is null when service is undefined', () => {
    expect(makeServiceType().getErrorMessage({ service: undefined })).toBeNull()
  })

  test('getErrorMessage requires a destination node', () => {
    expect(
      makeServiceType().getErrorMessage({
        service: { destination_node_id: null },
      })
    ).toBe('serviceType.coreGotoNodeDestinationRequired')
  })

  test('getErrorMessage passes when a destination node is set', () => {
    expect(
      makeServiceType().getErrorMessage({
        service: { destination_node_id: 42 },
      })
    ).not.toBe('serviceType.coreGotoNodeDestinationRequired')
  })
})
