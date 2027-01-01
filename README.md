<p align="center">
  <img
    src=".github/assets/form0-icon.svg"
    alt="form0 icon"
    width="100"
  />
</p>

<h1 align="center">form0-react</h1>

<p align="center">
  React bindings and customizable field renderers for schema-driven forms.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/form0-react"><img alt="npm version" src="https://img.shields.io/npm/v/form0-react"></a>
  <a href="https://www.npmjs.com/package/form0-react"><img alt="npm downloads" src="https://img.shields.io/npm/dm/form0-react"></a>
  <a href="https://github.com/paqu-io/form0-react/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/paqu-io/form0-react/actions/workflows/ci.yml/badge.svg"></a>
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/npm/l/form0-react"></a>
  <a href="https://docs.form0.dev"><img alt="Documentation" src="https://img.shields.io/badge/docs-docs.form0.dev-2563eb"></a>
  <a href="https://form0.dev"><img alt="Website" src="https://img.shields.io/badge/site-form0.dev-0f172a"></a>
  <img alt="npm last update" src="https://img.shields.io/npm/last-update/form0-react">
  <a href="https://socket.dev/npm/package/form0-react"><img alt="Socket" src="https://socket.dev/api/badge/npm/package/form0-react"></a>
</p>

> [!NOTE]
> form0 is in active development and is available to use today. Its schema format and core
> concepts are stable in practice, but releases before 1.0 may include breaking changes. Pin your
> versions and review the release notes when upgrading. A formally stable release is coming.

`form0-react` is the React UI layer for the [form0 ecosystem](https://form0.dev). It combines the
`form0-core` engine with accessible default field renderers while allowing applications to replace
the presentation with their own components and design system.

## 🚀 Start with the CLI

For a new project, install [`form0-cli`](https://github.com/paqu-io/form0-cli) and follow the
[quickstart](https://docs.form0.dev/getting-started/quickstart). Choose the web application option
to start from the maintained React and Vite template.

Install `form0-react` directly when integrating it into an existing React application.

## 📦 Installation

```bash
npm install form0-react form0-core
```

Install compatible React peer dependencies if the application does not already provide them.

## ⚡ Quick example

```jsx
import { FormRenderer } from 'form0-react';
import 'form0-react/index.css';

const schema = {
  form: {
    name: 'Contact form',
    status_field: null,
    elements: [
      {
        type: 'TextField',
        key: 'name',
        data_name: 'name',
        label: 'Name',
        display: 'default',
        description: null,
        description_mode: null,
        required: true,
        required_conditions: null,
        visible: true,
        visible_conditions: null,
        read_only: false,
        read_only_conditions: null,
        default_value: null,
        pattern: null,
        pattern_description: null,
        supporting_image: false,
        supporting_image_path: null,
        supporting_image_display: null,
      },
    ],
  },
};

export function ContactForm() {
  return (
    <FormRenderer
      schema={schema}
      engineOptions={{ events: { recordKind: 'new' } }}
      onSubmit={(record) => console.log(record)}
    />
  );
}
```

`recordKind` says whether the record is new or already exists. It's the one engine option
`FormRenderer` always needs.

## 🧩 What it does

- **Save records.** `onSubmit` gets the finished record when everything in it is valid. If saving
  fails, throw the error, and the answers stay in the form.
  [Values and saving](https://docs.form0.dev/bindings/values-saving) also shows drafts.
- **Use your own components.** Replace the component of any field type, for one form or for the
  whole application.
  [Custom field renderers](https://docs.form0.dev/bindings/react/custom-renderers)
- **Fit it into your page.** Show the form in the page, in a modal or in a drawer, to edit or only
  to read.
  [Modes, placement, and navigation](https://docs.form0.dev/bindings/react/modes-placement-navigation)
- **Add what your application knows.** Your own content under the header, changes outside the form,
  or a reason why people can't submit yet.
  [FormRenderer](https://docs.form0.dev/bindings/react/form-renderer#consumer-owned-ui-and-state)
- **Give the form your own functions**, and hear about calculations that go wrong.
  [Engine options and diagnostics](https://docs.form0.dev/bindings/engine-options)
- **Send events** to the form from your own buttons, and know when one fails.
  [Events in your application](https://docs.form0.dev/bindings/events)
- **Run the engine in a worker** with `engineMode="worker"`.
  [Workers and performance](https://docs.form0.dev/bindings/react/workers-performance)
- **Draw building plans**, on computers and tablets. For phones, use
  [form0-react-native](https://github.com/paqu-io/form0-react-native).
  [Building plans in React](https://docs.form0.dev/bindings/react/building-plans)

## ✅ Requirements

- Node.js 22 or newer
- React 18 or 19
- React DOM 18 or 19
- `@vanilla-extract/css` 1.17.4 or newer

Worker mode requires a bundler that supports ESM module workers and rewrites
`new Worker(new URL(..., import.meta.url), { type: 'module' })`. Vite-based applications are
supported. `FormRenderer` uses the packaged worker when `engineMode="worker"`; custom worker URLs
and factories are not part of its public API.

## 📚 Documentation

- [Quickstart](https://docs.form0.dev/getting-started/quickstart)
- [Bindings overview](https://docs.form0.dev/bindings/overview)
- [Install and render with React](https://docs.form0.dev/bindings/react/install-render)
- [FormRenderer](https://docs.form0.dev/bindings/react/form-renderer)
- [Custom field renderers](https://docs.form0.dev/bindings/react/custom-renderers)
- [React API reference](https://docs.form0.dev/bindings/react/api-reference)
- [Web starter](https://github.com/paqu-io/form0-web-tmpl-react-vite)

## 🔒 Security

Schema expressions are evaluated by `form0-core`. Only use schemas from trusted authors and review
the [form0-core security policy](https://github.com/paqu-io/form0-core/blob/main/SECURITY.md).
Report vulnerabilities according to this repository's [security policy](./SECURITY.md).

## 🤝 Support and contributing

See [SUPPORT.md](https://github.com/paqu-io/form0-react/blob/main/SUPPORT.md) for help and
[CONTRIBUTING.md](https://github.com/paqu-io/form0-react/blob/main/CONTRIBUTING.md) to contribute.

If you find form0 ecosystem useful, a ⭐ on GitHub or a mention
in your project would be greatly appreciated.
It helps others discover the project!

## 📄 License

[MIT](./LICENSE)
