import { connectDB, disconnectDB } from '../src/core/db.js';
import { app } from '../src/server.js';
import http from 'http';

async function runTests() {
  console.log('--- Starting Contacts & Companies Integration Tests ---');
  await connectDB();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(5098, resolve));
  const baseUrl = 'http://localhost:5098';

  try {
    // 1. Register Workspace & User
    console.log('[Test 1] Registering workspace...');
    const registerRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sarah Connor',
        email: 'sarah@cyberdyne.com',
        password: 'Password123!',
        companyName: 'Cyberdyne Systems',
        currency: 'USD',
        timezone: 'America/Los_Angeles',
      }),
    });

    const regData = (await registerRes.json()) as any;
    const token = regData.token;
    const workspaceId = regData.workspace.id;
    console.log('✓ Registered workspace:', workspaceId);

    // 2. Create Company (Acme Corp with domain acme.com)
    console.log('[Test 2] Creating company with domain acme.com...');
    const companyRes = await fetch(`${baseUrl}/api/v1/companies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
      body: JSON.stringify({
        name: 'Acme Corporation',
        domain: 'acme.com',
        industry: 'Industrial Supplies',
        size: '50-200',
      }),
    });
    const companyData = (await companyRes.json()) as any;
    if (companyRes.status !== 201) {
      throw new Error(`Failed to create company: ${JSON.stringify(companyData)}`);
    }
    const companyId = companyData.company.id;
    console.log('✓ Company created with ID:', companyId);

    // 3. Create Contact with email john@acme.com (Domain auto-linking test)
    console.log('[Test 3] Creating contact with email john@acme.com (testing auto-linking)...');
    const contactRes = await fetch(`${baseUrl}/api/v1/contacts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
      body: JSON.stringify({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@acme.com',
        phone: '+1-555-0199',
        jobTitle: 'Head of Purchasing',
        lifecycleStage: 'Lead',
      }),
    });
    const contactData = (await contactRes.json()) as any;
    if (contactRes.status !== 201) {
      throw new Error(`Failed to create contact: ${JSON.stringify(contactData)}`);
    }
    if (contactData.contact.companyId !== companyId) {
      throw new Error(`Domain auto-linking failed: expected companyId ${companyId}, got ${contactData.contact.companyId}`);
    }
    const contactId = contactData.contact.id;
    console.log('✓ Contact created & domain auto-linked to Acme Corporation successfully!');

    // 4. Test 1-Character Prefix Search
    console.log('[Test 4] Testing 1-character instant prefix search (search="j")...');
    const searchRes = await fetch(`${baseUrl}/api/v1/contacts?search=j`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
    });
    const searchData = (await searchRes.json()) as any;
    if (searchData.contacts.length === 0 || searchData.contacts[0].firstName !== 'John') {
      throw new Error(`1-char search failed: ${JSON.stringify(searchData)}`);
    }
    console.log('✓ 1-character search successfully matched "John" from "j".');

    // 5. Test Duplicate Detection
    console.log('[Test 5] Testing duplicate email detection...');
    const dupRes = await fetch(`${baseUrl}/api/v1/contacts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
      body: JSON.stringify({
        firstName: 'John',
        lastName: 'Duplicate',
        email: 'john@acme.com',
      }),
    });
    if (dupRes.status !== 409) {
      throw new Error(`Expected 409 duplicate conflict but got ${dupRes.status}`);
    }
    console.log('✓ Duplicate contact attempt correctly flagged with 409 conflict.');

    // 6. Test Company Detail with Linked Contacts Count
    console.log('[Test 6] Fetching company detail to verify linked contacts aggregation...');
    const compDetailRes = await fetch(`${baseUrl}/api/v1/companies/${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
    });
    const compDetail = (await compDetailRes.json()) as any;
    if (compDetail.contacts.length !== 1 || compDetail.contacts[0].id !== contactId) {
      throw new Error(`Company linked contacts incorrect: ${JSON.stringify(compDetail)}`);
    }
    console.log('✓ Company detail returned linked contact list.');

    // 7. Verify Workspace Onboarding Checklist (firstContactAdded is true)
    console.log('[Test 7] Checking workspace onboarding checklist...');
    const wsRes = await fetch(`${baseUrl}/api/v1/workspaces/current`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-workspace-id': workspaceId,
      },
    });
    const wsData = (await wsRes.json()) as any;
    if (!wsData.workspace.onboarding.firstContactAdded) {
      throw new Error('Onboarding firstContactAdded was not set to true');
    }
    console.log('✓ Workspace onboarding firstContactAdded verified as true.');

    console.log('\n======================================================');
    console.log('🎉 ALL CONTACTS & COMPANIES INTEGRATION TESTS PASSED (7/7)');
    console.log('======================================================\n');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
