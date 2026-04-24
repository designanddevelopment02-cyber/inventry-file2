# Vsmart Inventory Security Specification

## Data Invariants
1. **Items**: Every item must have a unique `itemCode`. `currentStock` and `minStockLevel` must be non-negative.
2. **StockTransactions**: Every transaction must reference an existing `itemId`. `quantity` must be positive for GRN and negative for Issue/Dispatch (or always positive but type-contextual). In our implementation, we use positive quantity but type defines the direction.
3. **WIPEntry**: Raw materials used in WIP must be valid items. Status must follow a logical flow (Not Started -> In Progress -> Completed/Hold).
4. **Dispatches**: Must reference a valid `itemId` (usually Finished Goods).
5. **Users**: User profiles can only be created by the user themselves but roles are strictly managed (though in this demo we auto-assign Admin).

## The "Dirty Dozen" Payloads (Deny Cases)
1. **Unauthorized Item Creation**: Unauthenticated user trying to create an item.
2. **Identity Spoofing**: User A trying to update User B's profile.
3. **Invalid Item Code**: Item code with special characters or excessive length.
4. **Negative Stock**: Trying to set `currentStock` to a negative value.
5. **Orphaned Transaction**: Creating a transaction for a non-existent item.
6. **Role Escalation**: Normal user trying to change their role to 'Admin'.
7. **Invalid Operation**: Non-Admin trying to delete a locked record (e.g., a completed dispatch).
8. **Invalid Status Transition**: Moving a WIP from 'Completed' back to 'Not Started'.
9. **Junk ID Poisoning**: Trying to create a document with a 2KB junk character string as ID.
10. **Shadow Fields**: Adding an `isVerified: true` field to an item during update.
11. **Timestamp Spoofing**: Providing a manual `lastUpdated` timestamp from the client.
12. **PII Leak**: Non-admin user trying to list all user profiles including private info.

## Security Rules Implementation Strategy
- Use `isValidId` for all path variables.
- Use `isValidItem`, `isValidTransaction`, etc., for all writes.
- Enforce immutability on `itemCode` and `ownerId`.
- Enforce server timestamps for `lastUpdated`, `date`, `createdAt`.
- Use `affectedKeys().hasOnly()` for granular update control.
