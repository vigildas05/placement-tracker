const mongoose = require('mongoose');
const { STATUSES } = require('../src/constants/statuses');
const { app, request, registerUser, auth, createApplication, daysFromNow } = require('./helpers');

const BASE = '/api/applications';

describe('Applications API', () => {
  let alice;
  let bob;

  beforeEach(async () => {
    alice = await registerUser();
    bob = await registerUser();
  });

  describe('authentication', () => {
    it('rejects requests without a token', async () => {
      const res = await request(app).get(BASE);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /', () => {
    it('creates an application owned by the user with an initial history entry', async () => {
      const res = await request(app)
        .post(BASE)
        .set(auth(alice.token))
        .send({
          company: 'Google',
          role: 'SWE Intern',
          jobLink: 'https://careers.google.com/123',
          location: 'Bengaluru',
          stipend: 80000,
          deadline: '2030-01-15',
          notes: 'Referral from senior',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        company: 'Google',
        role: 'SWE Intern',
        status: 'Wishlist',
        stipend: 80000,
        user: alice.user._id,
      });
      expect(res.body.data.statusHistory).toHaveLength(1);
      expect(res.body.data.statusHistory[0].status).toBe('Wishlist');
    });

    it('ignores attempts to set the owner or history directly', async () => {
      const res = await request(app)
        .post(BASE)
        .set(auth(alice.token))
        .send({
          company: 'Acme',
          role: 'Intern',
          user: bob.user._id,
          statusHistory: [{ status: 'Offer' }],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user).toBe(alice.user._id);
      expect(res.body.data.statusHistory).toHaveLength(1);
    });

    it('rejects missing company and role with 400', async () => {
      const res = await request(app).post(BASE).set(auth(alice.token)).send({});

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
      expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['company', 'role']));
    });

    it('rejects an invalid status, link, stipend and deadline', async () => {
      const res = await request(app).post(BASE).set(auth(alice.token)).send({
        company: 'Acme',
        role: 'Intern',
        status: 'Ghosted',
        jobLink: 'not a url',
        stipend: -5,
        deadline: 'tomorrow-ish',
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.map((e) => e.field)).toEqual(
        expect.arrayContaining(['status', 'jobLink', 'stipend', 'deadline'])
      );
    });
  });

  describe('GET /', () => {
    it('lists only the current user’s applications', async () => {
      await createApplication(alice.token, { company: 'Alpha' });
      await createApplication(alice.token, { company: 'Beta' });
      await createApplication(bob.token, { company: 'Bobco' });

      const res = await request(app).get(BASE).set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data.map((a) => a.company).sort()).toEqual(['Alpha', 'Beta']);
    });

    it('filters by status', async () => {
      await createApplication(alice.token, { company: 'A', status: 'Applied' });
      await createApplication(alice.token, { company: 'B', status: 'Offer' });

      const res = await request(app).get(`${BASE}?status=Offer`).set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data.map((a) => a.company)).toEqual(['B']);
    });

    it('rejects an unknown status filter', async () => {
      const res = await request(app).get(`${BASE}?status=Nope`).set(auth(alice.token));

      expect(res.status).toBe(400);
    });

    it('searches company and role case-insensitively', async () => {
      await createApplication(alice.token, { company: 'Microsoft', role: 'Intern' });
      await createApplication(alice.token, { company: 'Acme', role: 'Data Analyst' });
      await createApplication(alice.token, { company: 'Zeta', role: 'Designer' });

      const byCompany = await request(app).get(`${BASE}?search=micro`).set(auth(alice.token));
      const byRole = await request(app).get(`${BASE}?search=ANALYST`).set(auth(alice.token));

      expect(byCompany.body.data.map((a) => a.company)).toEqual(['Microsoft']);
      expect(byRole.body.data.map((a) => a.company)).toEqual(['Acme']);
    });

    it('treats regex characters in search literally', async () => {
      await createApplication(alice.token, { company: 'C++ Labs' });
      await createApplication(alice.token, { company: 'Cxx Labs' });

      const res = await request(app)
        .get(`${BASE}?search=${encodeURIComponent('C++')}`)
        .set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data.map((a) => a.company)).toEqual(['C++ Labs']);
    });

    it('sorts by deadline ascending with missing deadlines last', async () => {
      await createApplication(alice.token, { company: 'NoDeadline' });
      await createApplication(alice.token, { company: 'Later', deadline: daysFromNow(20) });
      await createApplication(alice.token, { company: 'Sooner', deadline: daysFromNow(2) });

      const res = await request(app).get(`${BASE}?sort=deadline`).set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data.map((a) => a.company)).toEqual(['Sooner', 'Later', 'NoDeadline']);
    });

    it('rejects an unknown sort option', async () => {
      const res = await request(app).get(`${BASE}?sort=company`).set(auth(alice.token));

      expect(res.status).toBe(400);
    });
  });

  describe('GET /:id', () => {
    it('returns the application', async () => {
      const created = await createApplication(alice.token);

      const res = await request(app).get(`${BASE}/${created._id}`).set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data._id).toBe(created._id);
    });

    it('returns 400 for an invalid id', async () => {
      const res = await request(app).get(`${BASE}/not-an-id`).set(auth(alice.token));

      expect(res.status).toBe(400);
      expect(res.body.errors[0]).toEqual({ field: 'id', message: 'Invalid id' });
    });

    it('returns 404 for a non-existent id', async () => {
      const id = new mongoose.Types.ObjectId().toString();

      const res = await request(app).get(`${BASE}/${id}`).set(auth(alice.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ success: false, message: 'Application not found' });
    });
  });

  describe("another user's application", () => {
    let bobsApp;

    beforeEach(async () => {
      bobsApp = await createApplication(bob.token, { company: 'Private' });
    });

    it('cannot be read (404)', async () => {
      const res = await request(app).get(`${BASE}/${bobsApp._id}`).set(auth(alice.token));
      expect(res.status).toBe(404);
    });

    it('cannot be updated (404)', async () => {
      const res = await request(app)
        .put(`${BASE}/${bobsApp._id}`)
        .set(auth(alice.token))
        .send({ company: 'Hacked', role: 'Hacked' });
      expect(res.status).toBe(404);
    });

    it('cannot have its status changed (404)', async () => {
      const res = await request(app)
        .patch(`${BASE}/${bobsApp._id}/status`)
        .set(auth(alice.token))
        .send({ status: 'Rejected' });
      expect(res.status).toBe(404);
    });

    it('cannot be deleted (404)', async () => {
      const res = await request(app).delete(`${BASE}/${bobsApp._id}`).set(auth(alice.token));
      expect(res.status).toBe(404);
    });

    it('is left unchanged by those attempts', async () => {
      await request(app)
        .put(`${BASE}/${bobsApp._id}`)
        .set(auth(alice.token))
        .send({ company: 'Hacked', role: 'Hacked' });
      await request(app).delete(`${BASE}/${bobsApp._id}`).set(auth(alice.token));

      const res = await request(app).get(`${BASE}/${bobsApp._id}`).set(auth(bob.token));

      expect(res.status).toBe(200);
      expect(res.body.data.company).toBe('Private');
    });
  });

  describe('PUT /:id', () => {
    it('updates fields and clears optional ones sent as empty strings', async () => {
      const created = await createApplication(alice.token, {
        location: 'Pune',
        stipend: 10000,
        jobLink: 'https://example.com/job',
      });

      const res = await request(app)
        .put(`${BASE}/${created._id}`)
        .set(auth(alice.token))
        .send({ company: 'Acme Corp', role: 'SDE', location: '', stipend: '', jobLink: '' });

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ company: 'Acme Corp', role: 'SDE' });
      expect(res.body.data).not.toHaveProperty('location');
      expect(res.body.data).not.toHaveProperty('stipend');
      expect(res.body.data).not.toHaveProperty('jobLink');
    });

    it('records a status change made through the edit form', async () => {
      const created = await createApplication(alice.token);

      const res = await request(app)
        .put(`${BASE}/${created._id}`)
        .set(auth(alice.token))
        .send({ company: 'Acme', role: 'SDE Intern', status: 'Applied' });

      expect(res.body.data.statusHistory.map((h) => h.status)).toEqual(['Wishlist', 'Applied']);
    });

    it('rejects missing required fields with 400', async () => {
      const created = await createApplication(alice.token);

      const res = await request(app)
        .put(`${BASE}/${created._id}`)
        .set(auth(alice.token))
        .send({ company: '' });

      expect(res.status).toBe(400);
    });
  });

  describe('PATCH /:id/status', () => {
    it('changes status and appends to statusHistory', async () => {
      const created = await createApplication(alice.token);

      await request(app)
        .patch(`${BASE}/${created._id}/status`)
        .set(auth(alice.token))
        .send({ status: 'Applied' });
      const res = await request(app)
        .patch(`${BASE}/${created._id}/status`)
        .set(auth(alice.token))
        .send({ status: 'Interview' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('Interview');
      expect(res.body.data.statusHistory.map((h) => h.status)).toEqual([
        'Wishlist',
        'Applied',
        'Interview',
      ]);
    });

    it('does not add a history entry when the status is unchanged', async () => {
      const created = await createApplication(alice.token);

      const res = await request(app)
        .patch(`${BASE}/${created._id}/status`)
        .set(auth(alice.token))
        .send({ status: 'Wishlist' });

      expect(res.status).toBe(200);
      expect(res.body.data.statusHistory).toHaveLength(1);
    });

    it('rejects a missing or invalid status with 400', async () => {
      const created = await createApplication(alice.token);

      const missing = await request(app)
        .patch(`${BASE}/${created._id}/status`)
        .set(auth(alice.token))
        .send({});
      const invalid = await request(app)
        .patch(`${BASE}/${created._id}/status`)
        .set(auth(alice.token))
        .send({ status: 'Ghosted' });

      expect(missing.status).toBe(400);
      expect(invalid.status).toBe(400);
    });
  });

  describe('DELETE /:id', () => {
    it('deletes the application, after which it is 404', async () => {
      const created = await createApplication(alice.token);

      const del = await request(app).delete(`${BASE}/${created._id}`).set(auth(alice.token));
      const get = await request(app).get(`${BASE}/${created._id}`).set(auth(alice.token));

      expect(del.status).toBe(200);
      expect(del.body.data.id).toBe(created._id);
      expect(get.status).toBe(404);
    });
  });

  describe('GET /stats', () => {
    it('returns zero counts for a user with no applications', async () => {
      const res = await request(app).get(`${BASE}/stats`).set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(0);
      expect(Object.keys(res.body.data.byStatus)).toEqual(STATUSES);
      expect(Object.values(res.body.data.byStatus).every((n) => n === 0)).toBe(true);
      expect(res.body.data.upcomingDeadlines).toEqual([]);
    });

    it('counts per status and lists only deadlines in the next 7 days', async () => {
      await createApplication(alice.token, { company: 'A', status: 'Applied', deadline: daysFromNow(3) });
      await createApplication(alice.token, { company: 'B', status: 'Applied', deadline: daysFromNow(10) });
      await createApplication(alice.token, { company: 'C', status: 'Offer', deadline: daysFromNow(1) });
      await createApplication(alice.token, { company: 'D', status: 'Interview', deadline: daysFromNow(-2) });
      await createApplication(bob.token, { company: 'Bobs', status: 'Applied', deadline: daysFromNow(2) });

      const res = await request(app).get(`${BASE}/stats`).set(auth(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(4);
      expect(res.body.data.byStatus).toMatchObject({
        Wishlist: 0,
        Applied: 2,
        OA: 0,
        Interview: 1,
        Offer: 1,
        Rejected: 0,
      });
      expect(res.body.data.upcomingDeadlines.map((a) => a.company)).toEqual(['C', 'A']);
    });
  });
});
