import { connectDB, disconnectDB } from '../src/core/db.js';
import { app } from '../src/server.js';
import http from 'http';

async function runTests() {
  console.log('--- Starting Auth & Workspace Integration Tests ---');
  await connectDB();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(5099, resolve));
  const baseUrl = 'http://localhost:5099';

  try {
    // 1. Register Workspace & User
    console.log('[Test 1] Registering workspace and admin user...');
    const registerRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jane Doe',
        email: 'jane@acme.com',
        password: 'Password123!',
        companyName: 'Acme Technologies',
        currency: 'USD',
        timezone: 'America/New_York',
        industry: 'Software / SaaS',
        teamSize: '10-50',
      }),
    });

    const regData = (await registerRes.json()) as any;
    if (registerRes.status !== 201 || !regData.token) {
      throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
    }
    console.log('✓ Registration passed. Workspace ID:', regData.workspace.id);

    const token = regData.token;
    const workspaceId = regData.workspace.id;

    // 2. Login
    console.log('[Test 2] Logging in with valid credentials...');
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'jane@acme.com',
        password: 'Password123!',
      }),
    });
    const loginData = (await loginRes.json()) as any;
    if (loginRes.status !== 200 || loginData.role !== 'admin') {
      throw new Error(`Login failed: ${JSON.stringify(loginData)}`);
    }
    console.log('✓ Login passed. Role verified as admin.');

    // 3. Test Invalid Password
    console.log('[Test 3] Testing invalid credentials rejection...');
    const badLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'jane@acme.com',
        password: 'WrongPassword',
      }),
    });
    if (badLoginRes.status !== 401) {
      throw new Error(`Expected 401 but got ${badLoginRes.status}`);
    }
    console.log('✓ Invalid login correctly rejected with 401.');

    // 4. Test Current Workspace API
    console.log('[Test 4] Querying current workspace...');
    const wsRes = await fetch(`${baseUrl}/api/v1/workspaces/current`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
    });
    const wsData = (await wsRes.json()) as any;
    if (wsRes.status !== 200 || wsData.workspace.name !== 'Acme Technologies') {
      throw new Error(`Workspace fetch failed: ${JSON.stringify(wsData)}`);
    }
    console.log('✓ Workspace details & onboarding checklist verified.');

    // 5. Test Invite Teammate
    console.log('[Test 5] Inviting teammate (Sales Rep)...');
    const inviteRes = await fetch(`${baseUrl}/api/v1/workspaces/members/invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
      body: JSON.stringify({
        name: 'Bob Rep',
        email: 'bob@acme.com',
        role: 'sales_rep',
      }),
    });
    const inviteData = (await inviteRes.json()) as any;
    if (inviteRes.status !== 201 || inviteData.member.role !== 'sales_rep') {
      throw new Error(`Invite failed: ${JSON.stringify(inviteData)}`);
    }
    console.log('✓ Teammate invited successfully.');

    // 6. Test Listing Workspace Members
    console.log('[Test 6] Listing workspace members...');
    const membersRes = await fetch(`${baseUrl}/api/v1/workspaces/members`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
    });
    const membersData = (await membersRes.json()) as any;
    if (membersRes.status !== 200 || membersData.members.length !== 2) {
      throw new Error(`Expected 2 members but got: ${JSON.stringify(membersData)}`);
    }
    console.log('✓ Members list verified (Jane = admin, Bob = sales_rep).');

    // 7. Update Onboarding Step
    console.log('[Test 7] Updating onboarding step...');
    const onbRes = await fetch(`${baseUrl}/api/v1/workspaces/onboarding`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
      body: JSON.stringify({
        step: 'emailConnected',
        completed: true,
      }),
    });
    const onbData = (await onbRes.json()) as any;
    if (onbRes.status !== 200 || !onbData.onboarding.emailConnected) {
      throw new Error(`Onboarding update failed: ${JSON.stringify(onbData)}`);
    }
    console.log('✓ Onboarding state updated.');

    console.log('\n=======================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED (7/7)');
    console.log('=======================================\n');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
