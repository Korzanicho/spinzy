module.exports = function configureBabel(api) {
  const isTestEnvironment = api.env('test');
  return {
    presets: ['babel-preset-expo'],
    plugins: isTestEnvironment ? ['require-context-hook'] : [],
  };
};
