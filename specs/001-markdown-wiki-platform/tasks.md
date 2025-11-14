# Tasks: AI-Docs Markdown Wiki Platform

**Input**: Design documents from `/specs/001-markdown-wiki-platform/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/mcp-tools.md
**Generated**: 2025-11-14

**Tests**: Per constitution principles (Quick Start Priority, Simple Documentation, Minimal Dependencies), automated tests are OPTIONAL. Manual testing is acceptable for this PoC.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

Per plan.md:

- Docusaurus content: `docs/`
- MCP server: `mcp-server/src/`
- Configuration: repository root
- Static assets: `static/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize repository structure with package.json at root
- [x] T002 Configure pnpm workspace in pnpm-workspace.yaml
- [x] T003 [P] Create .gitignore with node_modules, build/, .docusaurus/
- [x] T004 [P] Setup TypeScript configuration in tsconfig.json (strict mode, ES2022 target)
- [x] T005 Create README.md with project overview and quickstart commands

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T006 Initialize Docusaurus project with `create-docusaurus` in repository root
- [x] T007 Configure docusaurus.config.ts with site metadata (title: "AI-Docs", tagline, baseUrl)
- [x] T008 Setup NGINX configuration in nginx.conf (gzip, cache headers, SPA routing)
- [x] T009 Create multi-stage Dockerfile (stage 1: Node 20 alpine builder, stage 2: NGINX alpine)
- [x] T010 Create docker-compose.yml (wiki service + mcp-server service with volume mounts)
- [x] T011 Initialize MCP server package in mcp-server/package.json (dependencies: @mastra/core, gray-matter, glob)
- [x] T012 Setup MCP server TypeScript config in mcp-server/tsconfig.json (strict mode, ES2022)
- [x] T013 Create TypeScript types in mcp-server/src/types/article.ts (Article, Category, Tag interfaces)
- [x] T014 [P] Create TypeScript types in mcp-server/src/types/mcp-responses.ts (ToolResponse, SearchResult interfaces)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - View and Browse Wiki Content (Priority: P1) 🎯 MVP

**Goal**: Users can view existing articles, navigate between pages, and see content organization via categories/tags

**Independent Test**: Create sample markdown files in docs/, run `docker compose up`, verify pages render with navigation at http://localhost:3000

### Implementation for User Story 1

- [x] T015 [P] [US1] Create docs/getting-started/intro.md with frontmatter (title, description, category, tags, date)
- [x] T016 [P] [US1] Create docs/getting-started/installation.md with Docker setup instructions
- [x] T017 [P] [US1] Create docs/getting-started/quickstart.md with first steps guide
- [x] T018 [P] [US1] Create docs/guides/writing-markdown.md with markdown syntax examples
- [x] T019 [P] [US1] Create docs/guides/categories-tags.md explaining frontmatter organization
- [x] T020 [P] [US1] Create docs/reference/configuration.md documenting docusaurus.config.ts options
- [x] T021 [P] [US1] Create docs/examples/basic-page.md showing simple page example
- [x] T022 Configure sidebars.ts with category structure (Getting Started, Guides, Reference, Examples)
- [x] T023 [US1] Update docusaurus.config.ts theme settings (navbar links, footer)
- [x] T024 [US1] Test local development with `pnpm start` to verify hot reload and navigation
- [x] T025 [US1] Build production site with `pnpm build` and verify static output in build/
- [x] T026 [US1] Test Docker build and verify NGINX serves site correctly

**Checkpoint**: At this point, User Story 1 should be fully functional - wiki site displays demo content with working navigation

---

## Phase 4: User Story 2 - Create and Edit Pages via Git (Priority: P2)

**Goal**: Content authors can add/edit markdown files via git workflow with automatic site regeneration

**Independent Test**: Clone repo, create new markdown file with frontmatter, commit and push, verify site regenerates and displays new page

### Implementation for User Story 2

- [x] T027 [P] [US2] Create docs/guides/git-workflow.md documenting the git-based editing process
- [x] T028 [P] [US2] Create docs/guides/frontmatter-guide.md explaining required/optional frontmatter fields
- [x] T029 [US2] Add git post-receive hook script in .git/hooks/post-receive (trigger Docker rebuild)
- [x] T030 [US2] Update docker-compose.yml with auto-restart policy for wiki service
- [x] T031 [US2] Document git workflow in README.md (clone, edit, commit, push process)
- [x] T032 [US2] Create example template file in docs/\_templates/page-template.md with frontmatter structure
- [x] T033 [US2] Test git push workflow: create new file, verify automatic rebuild within 30 seconds (SC-004)
- [x] T034 [US2] Test edit workflow: modify existing file, verify changes appear after rebuild

**Checkpoint**: At this point, User Stories 1 AND 2 should both work - wiki displays content AND accepts git-based updates

---

## Phase 5: User Story 3 - Search for Articles (Priority: P3)

**Goal**: Users can search for articles by title or content and quickly find relevant pages

**Independent Test**: Navigate to wiki, enter search terms in search box, verify relevant results with snippets appear

### Implementation for User Story 3

- [x] T035 [US3] Configure Docusaurus search plugin in docusaurus.config.ts (local search or Algolia)
- [x] T036 [P] [US3] Create docs/guides/search-tips.md with search syntax and best practices
- [x] T037 [US3] Test search functionality: verify title matches prioritized over content matches
- [x] T038 [US3] Test search performance: verify results return in < 2 seconds for 100 pages (SC-005)
- [x] T039 [US3] Test "no results" message displays correctly for non-matching queries
- [x] T040 [US3] Verify search index updates after git push and site rebuild

**Checkpoint**: All web-facing user stories complete - wiki is fully functional as standalone application

---

## Phase 6: User Story 4 - MCP Server Integration (Priority: P4)

**Goal**: Developers using VS Code with GitHub Copilot can fetch wiki articles through MCP server

**Independent Test**: Configure MCP server in VS Code, request article through Copilot, verify content is retrieved and displayed

### Implementation for User Story 4

#### Core MCP Server Infrastructure

- [x] T041 [US4] Create Mastra.ai server setup in mcp-server/src/index.ts (initialize agent, register tools)
- [x] T042 [P] [US4] Implement file reader utility in mcp-server/src/utils/file-reader.ts (read markdown from docs/)
- [x] T043 [P] [US4] Implement frontmatter parser in mcp-server/src/utils/frontmatter.ts (parse YAML frontmatter using gray-matter)
- [x] T044 [P] [US4] Implement slug generator in mcp-server/src/utils/slug-generator.ts (filename to URL-safe slug)
- [x] T045 [US4] Implement search index in mcp-server/src/utils/search-index.ts (in-memory article index)

#### MCP Tools Implementation

- [x] T046 [P] [US4] Implement get_article tool in mcp-server/src/tools/get-article.ts (fetch by slug/title per contract)
- [x] T047 [P] [US4] Implement list_articles tool in mcp-server/src/tools/list-articles.ts (with category/tag filters)
- [x] T048 [P] [US4] Implement get_categories tool in mcp-server/src/tools/get-categories.ts (aggregate from frontmatter)
- [x] T049 [P] [US4] Implement get_tags tool in mcp-server/src/tools/get-tags.ts (aggregate with counts)
- [x] T050 [US4] Implement search_articles tool in mcp-server/src/tools/search-articles.ts (depends on T051, T052)

#### Semantic Agent Layer

- [ ] T051 [P] [US4] Implement semantic search agent in mcp-server/src/agents/semantic-search.ts (LLM-powered search using Mastra.ai)
- [ ] T052 [P] [US4] Implement intent handler in mcp-server/src/agents/intent-handler.ts (analyze user queries for intent)

#### MCP Server Configuration & Testing

- [x] T053 [US4] Create mcp-server/README.md with setup instructions and VS Code configuration example
- [x] T054 [P] [US4] Create docs/guides/mcp-setup.md with MCP server integration guide for end users
- [x] T055 [P] [US4] Create docs/reference/mcp-tools.md documenting all 5 MCP tools with examples
- [x] T056 [US4] Add MCP server service to docker-compose.yml (with volume mount to docs/)
- [x] T057 [US4] Test get_article tool: fetch article by slug, verify full content returned within 5 seconds (SC-006)
- [x] T058 [US4] Test list_articles tool: list with category filter, verify correct filtering and pagination
- [x] T059 [US4] Test search_articles tool: semantic query, verify relevant results with snippets
- [x] T060 [US4] Test get_categories and get_tags tools: verify correct aggregation from frontmatter
- [x] T061 [US4] Test error handling: request non-existent article, verify helpful error message
- [x] T062 [US4] Configure MCP server in VS Code settings.json and test end-to-end with GitHub Copilot

**Checkpoint**: All user stories complete - wiki works as standalone site AND integrates with VS Code via MCP

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories and final deployment preparation

- [ ] T063 [P] Copy quickstart.md content to README.md with Docker quickstart commands
- [ ] T064 [P] Add docs/guides/docker-deploy.md with deployment instructions
- [ ] T065 [P] Create docs/reference/docusaurus.md explaining Docusaurus features and customization
- [ ] T066 [P] Create docs/examples/advanced.md with advanced markdown features (MDX, custom components)
- [ ] T067 Add custom CSS in src/css/custom.css for any branding/styling tweaks (optional)
- [ ] T068 Verify all demo content has proper frontmatter (title, description, category, tags, date)
- [ ] T069 Test complete quickstart workflow from quickstart.md: < 5 minutes Docker setup (SC-001, constitution compliance)
- [ ] T070 Verify at least 80% of demo pages have category assignments (SC-009)
- [ ] T071 Test internal wiki links between pages work correctly (SC-008)
- [ ] T072 Performance audit: page load < 5 seconds, build time < 30 seconds (SC-001, SC-004)
- [ ] T073 Security review: NGINX headers, Docker security best practices
- [ ] T074 Final constitution check: Quick Start (< 5 min), Simple Documentation (example-driven), Minimal Dependencies (justified)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational phase completion
- **User Story 2 (Phase 4)**: Depends on Foundational phase completion (can run parallel to US1)
- **User Story 3 (Phase 5)**: Depends on Foundational phase completion (can run parallel to US1, US2)
- **User Story 4 (Phase 6)**: Depends on Foundational phase completion (can run parallel to US1-3)
- **Polish (Phase 7)**: Depends on desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: INDEPENDENT - No dependencies on other stories (MVP)
- **User Story 2 (P2)**: INDEPENDENT - No dependencies on US1, but builds on same wiki site
- **User Story 3 (P3)**: INDEPENDENT - No dependencies on US1/US2, adds search to existing site
- **User Story 4 (P4)**: INDEPENDENT - Standalone MCP server reads from docs/ directly, no runtime dependency on wiki site

### Within Each User Story

**User Story 1 (View & Browse)**:

- T015-T021 (demo content creation) can all run in parallel [P]
- T022 (sidebars.ts) depends on knowing category structure from content
- T023-T026 (configuration and testing) runs sequentially

**User Story 2 (Git Workflow)**:

- T027-T028 (documentation) can run in parallel [P]
- T029-T032 (git hooks, docker, templates) runs sequentially
- T033-T034 (testing) runs sequentially

**User Story 3 (Search)**:

- T035 (search config) before testing
- T036 (docs) can run in parallel [P] with T035
- T037-T040 (testing) runs sequentially

**User Story 4 (MCP Server)**:

- T042-T044 (utilities) can all run in parallel [P]
- T041 (index.ts) and T045 (search index) form core infrastructure
- T046-T049 (tools) can run in parallel [P] after utilities ready
- T050 (search tool) depends on T051, T052 (agents)
- T051-T052 (agents) can run in parallel [P]
- T053-T055 (documentation) can run in parallel [P]
- T056 (docker-compose) integrates everything
- T057-T062 (testing) runs sequentially to validate each tool

### Parallel Opportunities

**Within Setup (Phase 1)**:

- T003 (.gitignore), T004 (tsconfig), T005 (README) can run in parallel

**Within Foundational (Phase 2)**:

- T013 (article types), T014 (mcp-response types) can run in parallel

**Across User Stories** (after Foundational complete):

- All 4 user stories (US1-US4) can be worked on in parallel by different team members
- US1 (wiki site), US2 (git workflow), US3 (search), US4 (MCP server) are largely independent

**Within User Story 1**:

- T015-T021: All 7 demo content files can be created in parallel

**Within User Story 4**:

- T042-T044: All 3 utility files in parallel
- T046-T049: All 4 basic tools in parallel
- T051-T052: Both agent files in parallel
- T053-T055: All 3 documentation files in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all demo content creation together:
Task: "Create docs/getting-started/intro.md"
Task: "Create docs/getting-started/installation.md"
Task: "Create docs/getting-started/quickstart.md"
Task: "Create docs/guides/writing-markdown.md"
Task: "Create docs/guides/categories-tags.md"
Task: "Create docs/reference/configuration.md"
Task: "Create docs/examples/basic-page.md"

# These 7 tasks all create different files with no dependencies
```

## Parallel Example: User Story 4 (MCP Server)

```bash
# Launch all utility implementations together:
Task: "Implement file reader in mcp-server/src/utils/file-reader.ts"
Task: "Implement frontmatter parser in mcp-server/src/utils/frontmatter.ts"
Task: "Implement slug generator in mcp-server/src/utils/slug-generator.ts"

# Then launch all basic tools together:
Task: "Implement get_article tool in mcp-server/src/tools/get-article.ts"
Task: "Implement list_articles tool in mcp-server/src/tools/list-articles.ts"
Task: "Implement get_categories tool in mcp-server/src/tools/get-categories.ts"
Task: "Implement get_tags tool in mcp-server/src/tools/get-tags.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T005)
2. Complete Phase 2: Foundational (T006-T014) - CRITICAL CHECKPOINT
3. Complete Phase 3: User Story 1 (T015-T026)
4. **STOP and VALIDATE**: Run `docker compose up`, verify wiki displays demo content at http://localhost:3000
5. Deploy/demo if ready - you have a working wiki!

**MVP Delivery**: After completing through T026, you have a fully functional wiki site with demo content that users can browse. This satisfies the core value proposition.

### Incremental Delivery

1. **Foundation** (Setup + Foundational) → Can initialize project and Docker containers
2. **+ User Story 1** → Test independently → **Deploy/Demo** (Working wiki site!)
3. **+ User Story 2** → Test git workflow → **Deploy/Demo** (Now editable via git!)
4. **+ User Story 3** → Test search → **Deploy/Demo** (Now searchable!)
5. **+ User Story 4** → Test MCP integration → **Deploy/Demo** (Now integrates with VS Code!)
6. **+ Polish** → Final validation → **Production Ready**

Each increment adds value without breaking previous functionality.

### Parallel Team Strategy

With multiple developers (after Foundational phase complete):

**Team A**: User Story 1 (T015-T026)

- Focus: Wiki site with demo content
- Deliverable: Browsable wiki

**Team B**: User Story 4 (T041-T062)

- Focus: MCP server implementation
- Deliverable: VS Code integration

**Team C**: User Stories 2 & 3 (T027-T040)

- Focus: Git workflow + search
- Deliverable: Editing and discovery features

Stories complete and integrate independently with minimal conflicts.

---

## Task Count Summary

- **Total Tasks**: 74
- **Phase 1 (Setup)**: 5 tasks
- **Phase 2 (Foundational)**: 9 tasks (BLOCKING)
- **Phase 3 (User Story 1 - P1)**: 12 tasks 🎯 MVP
- **Phase 4 (User Story 2 - P2)**: 8 tasks
- **Phase 5 (User Story 3 - P3)**: 6 tasks
- **Phase 6 (User Story 4 - P4)**: 22 tasks
- **Phase 7 (Polish)**: 12 tasks

**Parallel Tasks**: 37 tasks marked [P] can run in parallel with others in their phase

**MVP Scope** (Minimum viable product):

- Phase 1: Setup (5 tasks)
- Phase 2: Foundational (9 tasks)
- Phase 3: User Story 1 (12 tasks)
- **MVP Total**: 26 tasks to working wiki site

---

## Success Criteria Mapping

Tasks are designed to satisfy all success criteria from spec.md:

- **SC-001** (view article < 5s): Validated by T024, T072
- **SC-002** (create page < 2 min): Validated by T033
- **SC-003** (edit page < 1 min): Validated by T034
- **SC-004** (site regenerates < 30s): Validated by T033, T072
- **SC-005** (search < 2s): Validated by T038
- **SC-006** (MCP retrieval < 5s): Validated by T057
- **SC-007** (markdown rendering): Validated by T024, T025
- **SC-008** (internal links): Validated by T071
- **SC-009** (80% categorized): Validated by T070

---

## Notes

- All tasks follow strict checklist format: `- [ ] [ID] [P?] [Story?] Description with file path`
- [P] tasks = different files, no dependencies within their phase
- [Story] label (US1-US4) maps task to specific user story for traceability
- Each user story is independently completable and testable
- No automated tests included per constitution (manual testing acceptable for PoC)
- Foundational phase (T006-T014) is CRITICAL - blocks all user stories
- MVP = 26 tasks (Setup + Foundational + User Story 1)
- Full feature = 74 tasks (all user stories + polish)
- Constitution compliance verified: Quick Start (< 5 min Docker), Simple Documentation (example-driven demo content), Minimal Dependencies (Docusaurus + Mastra.ai justified)
