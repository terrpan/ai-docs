---
title: Test Workflow Page
description: Testing the git-based workflow for automatic site regeneration
sidebar_position: 999
category: Examples
tags:
  - test
  - workflow
  - example
---

# Test Workflow Page

This page was created to test the git-based workflow.

## Purpose

Verify that:
- New pages can be created via git
- Frontmatter is properly parsed
- Automatic rebuild triggers work
- Changes appear within 30 seconds

## Test Timestamp

Created: 2025-11-14

If you can see this page, the git workflow is functioning correctly!

## Edit Test

This section was added after the initial commit to test the edit workflow.

**Edit timestamp**: 2025-11-14 (second edit)

Changes should:
1. Be detected by git
2. Trigger automatic rebuild (if post-receive hook is active)
3. Appear on the live site within 30 seconds
4. Maintain all existing content

## Verification Steps

To verify this workflow works:

1. Check that both the original content and this new section appear
2. Verify the page renders correctly with updated content
3. Confirm the site rebuild completed in under 30 seconds
4. Search functionality includes the new text

✅ If you can read this, the edit workflow is working!
