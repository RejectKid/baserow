import { vi } from 'vitest'
import { TestApp } from '@baserow/test/helpers/testApp'
import { Event } from '@baserow/modules/builder/eventTypes'

describe('Builder event types', () => {
  let testApp = null

  beforeEach(() => {
    testApp = new TestApp()
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await testApp.afterEach()
  })

  test('does not execute workflow actions that are in error', async () => {
    const app = testApp.getApp()
    const element = {
      id: 3,
      type: 'button',
      page_id: 1,
    }
    const page = {
      id: 1,
      shared: false,
      order: 1,
      graph: {},
      elements: [element],
      elementMap: { [element.id]: element },
      path: '/',
      path_params: [],
    }
    const targetPage = {
      id: 2,
      shared: false,
      order: 2,
      graph: {},
      elements: [],
      elementMap: {},
      path: '/details/:slug',
      path_params: [{ name: 'slug', type: 'text' }],
    }
    const builder = {
      id: 1,
      pages: [page, targetPage],
    }
    const workflowAction = {
      id: 4,
      type: 'open_page',
      event: 'click',
      navigation_type: 'page',
      navigate_to_page_id: targetPage.id,
      page_parameters: [{ name: 'slug', value: {} }],
    }
    const workflowActionType = app.$registry.get('workflowAction', 'open_page')
    const executeSpy = vi.spyOn(workflowActionType, 'execute')
    const dispatchSpy = vi.spyOn(app.$store, 'dispatch')
    const event = new Event({ app, name: 'click', label: 'Click' })

    await event.fire({
      workflowActions: [workflowAction],
      applicationContext: {
        builder,
        page,
        element,
        mode: 'preview',
        workspace: { id: 1 },
        recordIndexPath: [],
      },
    })

    expect(executeSpy).not.toHaveBeenCalled()
    expect(dispatchSpy).not.toHaveBeenCalledWith(
      'builderWorkflowAction/setDispatching',
      expect.any(Object)
    )
  })
})
