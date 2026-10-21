import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Server-side RBAC protection for /admin and /api/admin
    if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
      if (!token || token.role !== "ADMIN") {
        if (path.startsWith("/api/")) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Quyền truy cập bị từ chối. Thao tác này yêu cầu quyền Quản trị viên (ADMIN).",
            },
            { status: 403 }
          );
        }

        const unauthorizedUrl = new URL("/auth/unauthorized", req.url);
        return NextResponse.rewrite(unauthorizedUrl);
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;
        if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
          return !!token;
        }
        return true;
      },
    },
    pages: {
      signIn: "/auth/login",
    },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
