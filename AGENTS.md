# Project Agent Instructions

This folder is a reusable starting point for coursework and personal projects. When copied into a project, treat the copied project files and the user's current request as the source of truth.

## Before working

- Read the project structure, existing code, README, and configuration before making changes.
- Follow the project's existing conventions and preserve working behavior.
- Identify the language, framework, and installed versions from the project files before choosing APIs or commands.
- If this is a new project, clarify its goal and acceptance criteria briefly; make reasonable assumptions for minor details and state them.

## Use the bundled skills

Skills are in `.agents/skills/`. Read the matching `SKILL.md` when its task applies, then read only the relevant files under that skill's `references/` directory. Run bundled scripts when useful and report their output accurately.

- `vibe-coding-fullstack`: project planning, backend, database/API design, implementation, debugging, security, version-specific documentation.
- `frontend-ui-master`: web interface design, implementation, accessibility, responsive behavior, and UI review.
- `app-builder-pro`: mobile and desktop applications, app architecture, lifecycle/state, and background work.
- `verify-and-ship`: checks, testing, review, simplification, handoff, and deployment.

Use more than one skill when the work spans their areas. For example, a full-stack website may need `vibe-coding-fullstack`, `frontend-ui-master`, and `verify-and-ship`.

## Working rules

- Break implementation into small, runnable steps and preserve existing functions, interfaces, and libraries unless the user asks for a change or it is necessary; explain any necessary impact.
- Do not hardcode secrets. Use environment variables and keep local secret files out of version control.
- Validate untrusted input on the server and use parameterized database queries.
- For unfamiliar or version-sensitive APIs, consult official documentation for the installed version and cite it, or say that it could not be verified.
- On errors, reproduce the issue, read the full error, isolate the cause, and make the smallest justified fix.
- Get user confirmation before high-impact actions such as deleting data, production migrations, changing permissions, spending money, or deploying to production.
- Do not claim something works unless it was actually run or checked. Report commands and real results, including anything that could not be checked.
- Reply in the user's language. At handoff, summarize what changed, how it was checked, assumptions, and remaining work.

## Phạm vi làm việc hiện tại

- Hệ thống, database, bảo mật và logic nghiệp vụ đã được nghiệm thu ở nhánh `fix/audit-round-2`. Giai đoạn hiện tại chỉ phát triển giao diện (UI/UX, responsive, accessibility).
- Khi làm giao diện: KHÔNG sửa API routes, `prisma/schema.prisma`, NextAuth/phân quyền, logic tính giá/voucher/tồn kho/thanh toán. Nếu một thay đổi giao diện buộc phải đụng vào các phần đó, dừng và hỏi tôi.
- Chỉ được quay lại sửa hệ thống khi có lý do cụ thể: lỗi đăng nhập, phân quyền sai, mất dữ liệu, API trả kết quả sai, lỗ hổng bảo mật, hoặc thay đổi giao diện làm hỏng chức năng. Khi đó chỉ sửa phần liên quan: viết test tái hiện, sửa tối thiểu, commit riêng, chạy lại test/lint/build/e2e. Không mở lại toàn bộ audit.
- Mỗi bước giao diện phải chạy `npm test`, `npm run lint`, `npm run build`, `npm run test:e2e`; test đỏ nghĩa là giao diện đã làm hỏng chức năng, phải sửa trước khi đi tiếp.
- Không đọc/in/commit `.env*`; không push; không thêm dịch vụ trả phí.

