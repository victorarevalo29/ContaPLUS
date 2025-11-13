import mongoose from 'mongoose';

export const companyScopedPlugin = (schema, options = {}) => {
  if (!schema.path('companyId')) {
    schema.add({
      companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company',
        required: true,
        index: true
      }
    });
  }

  const scopePaths = options.scopePaths || ['find', 'findOne', 'findOneAndUpdate', 'countDocuments'];

  scopePaths.forEach((method) => {
    schema.pre(method, function (next) {
      if (!this.getQuery().companyId && this.$locals?.companyId) {
        this.where({ companyId: this.$locals.companyId });
      }
      next();
    });
  });

  schema.methods.withCompany = function (companyId) {
    this.companyId = companyId;
    return this;
  };

  schema.statics.forCompany = function (companyId) {
    return this.find({ companyId });
  };

  schema.index({ companyId: 1, createdAt: -1 });
};
