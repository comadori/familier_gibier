import recess from 'stylelint-config-recess-order';

// content だけを先頭に置き、残りは recess の標準順を使う
const groups = recess.rules['order/properties-order'].map((group) => ({
  ...group,
  properties: group.properties.filter((property) => property !== 'content'),
}));

export default {
  extends: ['stylelint-config-recess-order'],
  plugins: ['stylelint-scss'],
  rules: {
    'scss/at-extend-no-missing-placeholder': null,
    'order/order': [
      'dollar-variables',
      'custom-properties',
      'declarations',
      'rules',
      { type: 'at-rule', name: 'include' },
      { type: 'at-rule', name: 'media' },
    ],
    'order/properties-order': [{ properties: ['content'] }, ...groups],
  },
  overrides: [
    {
      files: ['**/*.scss'],
      customSyntax: 'postcss-scss',
    },
  ],
};
