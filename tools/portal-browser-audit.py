"""Audit generated portal routes using the repository demo on a loopback preview."""

import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ROUTES = ROOT / "src" / "routes"
DETAIL_RESOURCE = {"team": "users"}


def scan_routes():
    for file in sorted(ROUTES.rglob("*.tsx")):
        relative = file.relative_to(ROOT).as_posix()
        if file.stem == "__root":
            yield "__root__", relative
            continue
        route_ids = re.findall(r'createFileRoute\("([^"]+)"\)', file.read_text(encoding="utf-8"))
        if len(route_ids) != 1:
            raise RuntimeError(f"Expected one generated route in {relative}")
        yield route_ids[0], relative


def walk(page, base):
    page.goto(f"{base}/demo?reset=established", wait_until="domcontentloaded")
    page.locator(".portal-workspace").wait_for(timeout=15000)
    tenant = urlsplit(page.url).path.split("/")[2]
    sample_ids = page.evaluate("""() => Object.fromEntries(window.demo.mockStore.types().map(
       type => [type, window.demo.mockStore.table(type).all().find(row => !row.refs.environment)?.id ?? null]
    ))""")
    results = []

    for route, source in scan_routes():
        entry = {"route": route, "source": source}
        results.append(entry)
        if not route.startswith("/$accountId/app/") or route.endswith("/"):
            entry["result"] = "separate auth, layout or redirect check"
            continue
        path = route.replace("$accountId", tenant)
        if path.endswith("/$id"):
            resource = path.split("/")[-2]
            resource = DETAIL_RESOURCE.get(resource, resource)
            sample_id = sample_ids.get(resource)
            if not sample_id:
                entry["result"] = "demo dataset has no matching detail record"
                continue
            path = path.replace("$id", sample_id)
        errors = []
        record_error = lambda error: errors.append(error)
        page.on("pageerror", record_error)
        try:
            response = page.goto(f"{base}/demo{path}", wait_until="domcontentloaded")
            if not response or not response.ok:
                raise AssertionError("Unexpected HTTP status")
            main = page.locator(".portal-main")
            main.wait_for(timeout=6500)
            page.wait_for_function(
                """() => {
                    const main = document.querySelector('.portal-main');
                    return main && main.innerText.trim().length > 0;
                }""",
                timeout=6500,
            )
            if urlsplit(page.url).path.rstrip("/") != f"/demo{path}".rstrip("/"):
                raise AssertionError("Unexpected redirect")
            if page.locator('a[href*="keygen.sh/pricing"]').count():
                raise AssertionError("Upgrade link is present")
            if re.search("企业版|企业方案|查看价格|EE offering", main.inner_text()):
                raise AssertionError("Upgrade message is present")
            if errors:
                raise AssertionError(type(errors[0]).__name__)
            if page.evaluate("document.documentElement.scrollWidth > window.innerWidth"):
                raise AssertionError("Document overflowed the viewport")
            entry["result"] = "rendered in local demo"
        except Exception as error:
            entry["result"] = f"failed: {str(error).splitlines()[0]}"
        finally:
            page.remove_listener("pageerror", record_error)
    return results


def check_actions(page, base, artifacts):
    page.goto(f"{base}/demo?reset=established", wait_until="domcontentloaded")
    page.locator(".portal-workspace").wait_for(timeout=12000)
    tenant = urlsplit(page.url).path.split("/")[2]
    entry = f"{base}/demo/{tenant}"
    main = page.locator(".portal-main")

    page.goto(f"{entry}/app/dashboard", wait_until="domcontentloaded")
    main.get_by_text("到期热力图", exact=True).first.wait_for(timeout=12000)
    if artifacts:
        page.screenshot(animations="disabled", path=str(artifacts / "dashboard-loaded.png"))

    page.goto(f"{entry}/app/licenses", wait_until="domcontentloaded")
    main.get_by_role("heading", name="卡密", exact=True).wait_for(timeout=12000)
    main.locator("table tbody tr").first.wait_for(timeout=12000)
    page.get_by_role("navigation", name="分页").get_by_role("button", name="下一页").click()
    page.get_by_text("第 2 页", exact=True).wait_for(timeout=12000)
    page.get_by_role("navigation", name="分页").get_by_role("button", name="上一页").click()
    page.get_by_text("第 1 页", exact=True).wait_for(timeout=12000)
    main.get_by_role("button", name="新建卡密").click()
    dialog = page.get_by_role("dialog", name="新建卡密")
    dialog.wait_for(timeout=12000)
    dialog.get_by_role("button", name="下一步").wait_for(timeout=12000)
    if artifacts:
        page.screenshot(animations="disabled", path=str(artifacts / "license-create.png"))
    dialog.get_by_role("button", name="关闭", exact=True).click()
    dialog.wait_for(state="hidden", timeout=12000)

    license_id = page.evaluate("""() => {
        const store = window.demo.mockStore;
        const row = store.table('licenses').all().find(item => {
            const policy = store.table('policies').get(item.refs.policy?.id);
            return !item.refs.environment && !item.attributes.suspended && item.attributes.expiry
                && policy?.attributes.duration && policy?.attributes.renewalStrategy !== 'NO_RENEW';
        });
        return row.id;
    }""")
    page.goto(f"{entry}/app/licenses/{license_id}", wait_until="domcontentloaded")
    main.get_by_role("button", name="编辑", exact=True).click(timeout=12000)
    # The edit screen can be inline or a dialog, based on the active layout.
    page.get_by_text("编辑卡密", exact=True).last.wait_for(timeout=12000)
    page.get_by_role("dialog").get_by_role("button", name="关闭", exact=True).click()
    page.get_by_role("dialog").wait_for(state="hidden", timeout=12000)

    def license_attribute(key):
        return page.evaluate(
            "([id, key]) => window.demo.mockStore.table('licenses').get(id).attributes[key]",
            [license_id, key],
        )

    original_expiry = license_attribute("expiry")
    for action, key, expected in (
        ("续期", "expiry", lambda current: current != original_expiry),
        ("停用", "suspended", lambda current: current is True),
        ("恢复", "suspended", lambda current: current is False),
    ):
        main.get_by_role("button", name="操作", exact=True).click()
        page.get_by_role("menuitem", name=action, exact=True).click()
        confirmation = page.get_by_role("alertdialog")
        confirmation.get_by_role("button", name=action, exact=True).click()
        confirmation.wait_for(state="hidden", timeout=12000)
        if not expected(license_attribute(key)):
            raise AssertionError(f"Demo license action did not update {key}: {action}")
    return [
        "loaded analytics", "license pagination", "license create wizard",
        "license edit fields", "license renewal", "license suspend and reinstate",
    ]


def check_auth(browser, base, tenant):
    context = browser.new_context()
    def unauthenticated_profile(route):
        url = urlsplit(route.request.url)
        if url.netloc == urlsplit(base).netloc:
            route.continue_()
        elif url.path.endswith("/me"):
            route.fulfill(
                status=401,
                content_type="application/vnd.api+json",
                headers={"access-control-allow-origin": base},
                json={"errors": [{"title": "Unauthorized", "code": "UNAUTHORIZED"}]},
            )
        else:
            route.abort()

    context.route("**/*", unauthenticated_profile)
    page = context.new_page()
    checks = {}
    for path, expectation in {
        "/": "登录管理后台",
        "/auth/": "登录管理后台",
        "/auth/register": "登录管理后台",
        f"/{tenant}/": "登录管理后台",
        f"/{tenant}/auth/": "登录管理后台",
        f"/{tenant}/auth/login": "登录管理后台",
        f"/{tenant}/app/": "登录管理后台",
        f"/{tenant}/auth/forgot": "重置密码",
        f"/{tenant}/auth/reset": "设置新密码",
        f"/{tenant}/app/licenses": "登录管理后台",
        "/sso/error": "单点登录失败",
        "/goto/licenses": "登录管理后台",
        "/sso/": "找不到页面",
    }.items():
        page.goto(base + path, wait_until="domcontentloaded")
        route = path.replace(tenant, "$accountId")
        try:
            page.get_by_text(expectation, exact=True).first.wait_for(timeout=7500)
        except Exception as error:
            raise AssertionError(f"Auth or redirect check failed at {route}") from error
        checks[route] = "checked"
    context.close()
    return checks


def fill_demo_code(page):
    fields = page.locator('input[autocomplete="one-time-code"]')
    fields.last.wait_for(timeout=12000)
    for field, digit in zip(fields.all(), "123456", strict=True):
        field.fill(digit)


def check_demo_mfa(context, base, artifacts):
    page = context.new_page()
    page.goto(f"{base}/demo?reset=established", wait_until="domcontentloaded")
    page.locator(".portal-workspace").wait_for(timeout=12000)
    tenant = urlsplit(page.url).path.split("/")[2]
    demo_credentials = page.evaluate("() => window.demo.MOCK_CREDENTIALS")
    page.goto(f"{base}/demo/{tenant}/app/security", wait_until="domcontentloaded")
    page.get_by_role("button", name="启用", exact=True).click(timeout=12000)
    page.locator('input[autocomplete="current-password"]').fill(demo_credentials["password"])
    page.get_by_role("button", name="继续", exact=True).click(timeout=12000)
    fill_demo_code(page)
    page.get_by_role("button", name="激活", exact=True).click(timeout=12000)
    page.get_by_role("button", name="停用", exact=True).wait_for(timeout=12000)

    # The upstream seed password is shorter than the login form's minimum.
    # Update only the browser demo's in-memory fixture for this login check.
    demo_password = "Portal-demo-fixture!"
    page.evaluate("""({email, password}) => {
        const users = window.demo.mockStore.table('users');
        const user = users.all().find(row => row.attributes.email === email);
        if (!user) throw Error('Expected the local demo admin fixture');
        users.patch(user.id, {attributes: {password}});
    }""", {"email": demo_credentials["email"], "password": demo_password})

    page.locator('[data-sidebar="footer"] button[data-slot="dropdown-menu-trigger"]').click()
    page.get_by_role("menuitem", name="退出登录").click()
    page.wait_for_url(re.compile(r"/auth/"), timeout=12000)
    page.locator('input[type="email"]').fill(demo_credentials["email"], timeout=12000)
    page.get_by_role("button", name="继续", exact=True).click(timeout=12000)
    page.locator('input[autocomplete="current-password"]').fill(demo_password)
    page.get_by_role("button", name="登录", exact=True).click(timeout=12000)
    page.get_by_text("输入双重验证码", exact=True).wait_for(timeout=12000)
    if artifacts:
        page.screenshot(animations="disabled", path=str(artifacts / "demo-mfa.png"))
    fill_demo_code(page)
    page.locator(".portal-workspace").wait_for(timeout=12000)
    return "demo-only MFA enrollment, sign-out, password login and code entry"


def check_mobile_navigation(browser, base, width):
    context = browser.new_context(
        viewport={"width": width, "height": 760}, is_mobile=True, has_touch=True,
    )
    context.route("**/*", lambda route: route.continue_()
                  if urlsplit(route.request.url).netloc == urlsplit(base).netloc else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{base}/demo?reset=established", wait_until="domcontentloaded")
    main = page.locator(".portal-main")
    main.wait_for(timeout=12000)
    for category, link, heading in (
        ("授权管理", "产品", "产品"),
        ("版本与分发", "版本管理", "版本管理"),
        ("设置", "开发者", "开发者"),
        ("首页", "仪表盘", "仪表盘"),
    ):
        page.get_by_role("button", name="打开导航").tap(timeout=10000)
        page.get_by_role("button", name=category, exact=True).tap(timeout=10000)
        target = page.get_by_role("link", name=link, exact=True)
        href = target.get_attribute("href")
        target.tap(timeout=10000)
        page.wait_for_url(lambda address: urlsplit(address).path == href, timeout=12000)
        main.get_by_role("heading", name=heading, exact=True).wait_for(timeout=12000)
        page.get_by_role("button", name="关闭导航").wait_for(state="hidden", timeout=10000)
        assert not page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    assert not errors, errors
    context.close()


def check_browser(browser, base, tenant, artifacts):
    results = {}
    for width in (390, 820, 1440):
        context = browser.new_context(viewport={"width": width, "height": 900})
        context.route("**/*", lambda route: route.continue_()
                      if urlsplit(route.request.url).netloc == urlsplit(base).netloc else route.abort())
        page = context.new_page()
        page.goto(f"{base}/{tenant}/auth/login", wait_until="domcontentloaded")
        page.locator(".portal-auth-card").wait_for(timeout=12000)
        page.locator(".portal-auth-card input[type=email]").wait_for(timeout=12000)
        page.get_by_role("button", name=re.compile("切换到.*主题")).click()
        page.get_by_role("button", name=re.compile("切换到.*主题")).click()
        if artifacts:
            page.screenshot(animations="disabled", path=str(artifacts / f"login-{width}.png"))
        page.goto(f"{base}/demo?reset=established", wait_until="domcontentloaded")
        page.locator(".portal-main").wait_for(timeout=12000)
        page.get_by_role("heading", name="仪表盘", exact=True).wait_for(timeout=12000)
        page.get_by_text("到期热力图", exact=True).first.wait_for(timeout=12000)
        if width < 960:
            page.get_by_role("button", name="打开导航").click()
            page.get_by_role("button", name="关闭导航").click()
        if page.evaluate("document.documentElement.scrollWidth > window.innerWidth"):
            raise AssertionError(f"Viewport overflows at {width}px")
        if artifacts:
            page.screenshot(animations="disabled", path=str(artifacts / f"dashboard-{width}.png"))
        results[str(width)] = "login shell, theme toggle, dashboard and viewport"
        context.close()
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", nargs="?", default="http://127.0.0.1:4179")
    parser.add_argument("--tenant", required=True)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--artifacts", type=Path)
    parser.add_argument("--all-viewport-routes", action="store_true")
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in {"127.0.0.1", "localhost", "::1"}:
        parser.error("Only a local or SSH-forwarded preview is supported.")
    if args.artifacts:
        args.artifacts.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        context.route("**/*", lambda route: route.continue_()
                      if urlsplit(route.request.url).netloc == urlsplit(args.url).netloc else route.abort())
        report = {"routes": walk(context.new_page(), args.url)}
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        report["actions"] = check_actions(context.new_page(), args.url, args.artifacts)
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        report["mfa"] = check_demo_mfa(context, args.url, args.artifacts)
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        report["auth"] = check_auth(browser, args.url, args.tenant)
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        report["viewports"] = check_browser(browser, args.url, args.tenant, args.artifacts)
        report["mobile_navigation"] = []
        for width in (320, 390):
            check_mobile_navigation(browser, args.url, width)
            report["mobile_navigation"].append(width)
        if args.all_viewport_routes:
            report["responsive_routes"] = {}
            for width in (390, 820):
                responsive = browser.new_context(viewport={"width": width, "height": 900})
                responsive.route("**/*", lambda route: route.continue_()
                                 if urlsplit(route.request.url).netloc == urlsplit(args.url).netloc else route.abort())
                report["responsive_routes"][str(width)] = walk(responsive.new_page(), args.url)
                responsive.close()
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    outcomes = {}
    for result in report["routes"]:
        key = result["result"]
        outcomes[key] = outcomes.get(key, 0) + 1
    print(json.dumps(outcomes, ensure_ascii=False))
    failed = [row["route"] for row in report["routes"] if row["result"].startswith("failed:")]
    for width, result in report.get("responsive_routes", {}).items():
        missed = [row["route"] for row in result if row["result"].startswith("failed:")]
        print(f"{width}px: {sum(row['result'] == 'rendered in local demo' for row in result)} rendered")
        failed.extend(missed)
    if failed:
        print("Failed routes:", ", ".join(failed))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
