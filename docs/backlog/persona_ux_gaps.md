# pc_kanban - Persona UX & Production Readiness Gap Backlog

- **Layer / Bucket**: `layer2_domain_ai_fintech` (`L2_domain_engines`)
- **Routing Tier**: `proprietary` | **External Model**: `openai/gpt-6.2-sol-fast` (`ses_da2aa261fffeFnC5XAID3q7maV`)
- **Baseline**: `pc audit` compliant=`True` | tests passed=`True`

## ENG-PC_KANBAN-001: Exclude frozen prototype/prebuilt directories via ADR-L0-CLI-03 .pcignore and fix tracked em-dashes [P1] [OPEN]

- **Priority**: `P1` | **Size**: `1 SP` | **Labels**: `AI`, `dev`, `ai:autonomous`
- **Location**: `.pcignore:1`
- **Description**: Frozen prototype or prebuilt bundle flagged: pc audit scans frozen read-only prototype/ai_studio/ (! 2 issues found. (2 errors, 0 warnings) (ran in 64ms)); task audit passes 0 issues outside prototype/
- **Rationale**: ADR-L0-CLI-03 sanctions .pcignore exclusion for frozen prototype intake trees while enforcing zero em-dashes in active code/docs.
- **Acceptance Criteria**:
  - Add `.pcignore` citing ADR-L0-CLI-03 for frozen prototype dirs only.
  - Fix any em-dashes in active project docs/scripts.
- **Tea Verification Snippet**:
  ```tea
  GET /health -> 200
  ```

## ENG-PC_KANBAN-002: Build and verify the npm package [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/package.json:7`
- **Description**: The npm exports point to dist JavaScript and declarations, but the release command runs checks without building either artifact.
- **Rationale**: SA Enterprise Buyer: Passing source tests does not show that product teams can install and integrate the released library.
- **Acceptance Criteria**:
  - Build the JavaScript and declaration entry points before packaging.
  - Install the packed tarball in a clean React 19 consumer and verify the public import, TypeScript types, and styles.css export.
- **Tea Verification Snippet**:
  ```tea
  EXEC task package:verify -> 0
  ```

## ENG-PC_KANBAN-003: Use host-supplied comment attribution [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/components/CardDetailDialog.tsx:46`
- **Description**: The comment form lets users choose Human or Agent and assigns every post one of two hard-coded local author IDs.
- **Rationale**: SA Public-Sector SCM Evaluator: A reviewer cannot reliably attribute procurement notes to the person or automation that submitted them.
- **Acceptance Criteria**:
  - Use the host-supplied actor ID, name, and kind for new comments and remove the author-kind picker.
  - Keep existing comments readable and show a clear disabled posting state when the host supplies no actor.
- **Tea Verification Snippet**:
  ```tea
  EXEC npm --prefix web test -- -t 'host-supplied comment attribution' -> 0
  ```

## UX-PC_KANBAN-001: Add a tap-to-move action on web [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/components/KanbanCard.tsx:28`
- **Description**: The web board offers native drag and keyboard shortcuts for moving cards, but has no tap-based destination picker. Move rejections appear only in a visually hidden status region by default.
- **Rationale**: SA SME Owner: At 390px on budget Android, routine status changes should work with taps and show why a move failed.
- **Acceptance Criteria**:
  - At 390px, move a card using controls with at least 44px touch targets, without dragging, a hardware keyboard, or a network request from the library.
  - Use the existing move guards and show a visible reason when a column is full or a transition is blocked; leave the card in place.
- **Tea Verification Snippet**:
  ```tea
  EXEC npm --prefix web test -- -t 'tap to move' -> 0
  ```

## UX-PC_KANBAN-002: Make quick add work on empty grouped boards [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/components/KanbanBoard.tsx:184`
- **Description**: Quick add is rendered inside swimlanes generated from visible cards. On a new readiness board, or when a filter hides every card, there is no lane to render the form.
- **Rationale**: Customer Simulator: The first Add action can appear to do nothing, leaving the user without a way to create their first card.
- **Acceptance Criteria**:
  - Show and focus one quick-add form on an empty project-grouped board and when filters return zero cards.
  - Allow submission with a visible Add button. If a filter hides the new card, confirm creation and offer to clear the filter.
- **Tea Verification Snippet**:
  ```tea
  EXEC npm --prefix web test -- -t 'quick add on an empty grouped board' -> 0
  ```

## UX-PC_KANBAN-003: Move actual focus during keyboard navigation [P1] [OPEN]

- **Priority**: `P1` | **Size**: `3 SP` | **Labels**: `AI`, `ai:autonomous`
- **Location**: `web/src/components/KanbanBoard.tsx:89`
- **Description**: Arrow and letter shortcuts update the highlighted card and tab index without moving DOM focus. The board can announce a different card from the one the browser has focused.
- **Rationale**: SA Public-Sector SCM Evaluator: Keyboard-only users need the focused card to match what the board announces and what Enter opens.
- **Acceptance Criteria**:
  - Tab into a populated board, including one whose first column is empty, and use arrows to move actual focus between cards.
  - After filtering or switching swimlanes, keep focus on a valid visible target and ensure Enter opens the card that has focus.
- **Tea Verification Snippet**:
  ```tea
  EXEC npm --prefix web test -- -t 'keyboard navigation moves DOM focus' -> 0
  ```
