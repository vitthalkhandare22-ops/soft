# Security Specification - Fee Management System

## Data Invariants
1. A payment must always reference a valid student.
2. A payment's amount must not exceed the student's pending fees.
3. Every student/payment record must have an owner or be accessible by Admins/Accountants.
4. Users cannot change their own role.

## Dirty Dozen Payloads
1. Student creation with missing required fields (name, mobile).
2. Student creation with a negative `totalFees`.
3. Payment creation referencing a non-existent student ID.
4. Payment with an amount greater than the student's `pendingFees`.
5. Payment with an invalid payment mode (e.g., 'Bitcoin').
6. Unauthorized user trying to list all students.
7. Accountant trying to delete a student (if restricted).
8. User trying to elevate their own role to 'Admin'.
9. Student ID poisoning with an extremely long string.
10. Update student `paidFees` without a corresponding payment record.
11. Update `createdAt` of a student after creation.
12. Create a payment with a fake `receiptNumber` that doesn't follow the format.

## Test Runner (Simplified for IR)
- Verify `allow create` on `/students` works with valid payload + auth.
- Verify `allow create` on `/students` fails with invalid schema.
- Verify `allow list` on `/students` requires `isSignedIn()`.
- Verify `allow update` on `/users/{userId}` blocks setting `role` unless `isAdmin()`.
