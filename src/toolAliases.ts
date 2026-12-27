/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

const legacyAliases: Record<string, { name: string, operation: string }> = {
  browser_save_profile: { name: 'browser_manage_session_states', operation: 'save' },
  browser_switch_profile: { name: 'browser_manage_session_states', operation: 'restore' },
  browser_list_profiles: { name: 'browser_manage_session_states', operation: 'list' },
  browser_delete_profile: { name: 'browser_manage_session_states', operation: 'delete' },
  browser_workflow_list: { name: 'browser_workflow_manage', operation: 'list' },
  browser_workflow_active: { name: 'browser_workflow_manage', operation: 'active' },
  browser_workflow_cancel: { name: 'browser_workflow_manage', operation: 'cancel' },
  browser_workflow_register: { name: 'browser_workflow_manage', operation: 'register' },
  browser_memory_list: { name: 'browser_memory_manage', operation: 'list' },
  browser_memory_clear: { name: 'browser_memory_manage', operation: 'clear' },
};

export function resolveToolInvocation(name: string, args: Record<string, unknown> | undefined) {
  const alias = legacyAliases[name];
  return alias
    ? { name: alias.name, args: { ...args, operation: alias.operation } }
    : { name, args };
}
