<!--
  New Endpoint / New Service Request Template
  ============================================
  Fill in the placeholders below and hand this file (or its contents) to Claude,
  or run `/new-endpoint` and answer the prompts with these same values.

  Claude will scaffold every layer (endpoints, headers, API client, factory,
  model, schema, spec file) and apply all rules in CLAUDE.md automatically —
  you do not need to re-explain framework conventions.

  Leave a field blank if not applicable. Delete the instructional comments
  once filled in, or leave them — Claude will ignore them.
-->

## 1. Service / Domain

- **Is this a brand-new service?** <!-- yes / no -->
- **Domain name** <!-- e.g. marketing, billing, kam-service, or a new name like "loyalty-service" -->
- **Scope** <!-- internal / external -->
  <!-- internal  -> src/tests/Internal/{service}/
       external  -> src/tests/External/{domain}/ -->

## 2. Endpoint Details

- **HTTP Method** <!-- GET / POST / PUT / PATCH / DELETE -->
- **Endpoint path** <!-- e.g. /loyalty/v1/advertiser/{advertiser_id}/rewards -->
- **Operation name** <!-- camelCase, e.g. createReward, listRewards -->
- **Path/query params** <!-- e.g. advertiser_id (path), status (query, optional) -->
- **Request payload fields** (skip for GET/DELETE) <!-- field: type, required? -->
  <!--
  name: string, required
  amount: number, required
  metadata: object, optional
  -->
- **Expected success status code** <!-- 200 / 201 / 204 etc. -->

## 3. Auth (only needed for a brand-new service)

- **Env var name for the token** <!-- e.g. LOYALTY_TOKEN -->
- **Header style** <!-- x-token / Authorization Bearer / custom -->
- **Extra required headers** <!-- e.g. x-retailer-id, x-ubid — leave blank if none -->

## 4. Response Schema

- **Schema exists already?** <!-- yes, id: ___  /  no, generate new -->
- **Key response fields to assert** <!-- e.g. id, status, createdAt -->

## 5. Cleanup

- **Does a DELETE/revert endpoint exist for the created resource?** <!-- yes (name it) / no -->

## 6. Test Coverage

- **Test types** <!-- smoke / regression / contract / security / all -->
- **Negative cases needed** <!-- e.g. missing required field, invalid id, unauthorized -->

---

### Example (filled in)

```
1. Service / Domain
   Is this a brand-new service? yes
   Domain name: loyalty-service
   Scope: internal

2. Endpoint Details
   HTTP Method: POST
   Endpoint path: /loyalty/v1/advertiser/{advertiser_id}/rewards
   Operation name: createReward
   Path/query params: advertiser_id (path)
   Request payload fields:
     name: string, required
     points: number, required
     expiryDate: string, optional
   Expected success status code: 201

3. Auth
   Env var name: LOYALTY_TOKEN
   Header style: x-token
   Extra required headers: none

4. Response Schema
   Schema exists already? no, generate new
   Key response fields to assert: id, name, points, status

5. Cleanup
   Does a DELETE endpoint exist? yes, deleteReward

6. Test Coverage
   Test types: smoke, regression
   Negative cases needed: missing name, missing points, unauthorized (401)
```
