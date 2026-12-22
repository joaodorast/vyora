const baseUrl = process.env.VYORA_WEB_BASE
module.exports = ({config}) => baseUrl
  ? {...config, experiments: {...config.experiments, baseUrl}}
  : config
