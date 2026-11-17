export class DatabaseRepository {
  constructor(model) {
    if (!model || typeof model.findById !== 'function') {
      throw new TypeError('DatabaseRepository requires a Mongoose model.');
    }
    this.model = model;
  }

  create(data, options = {}) {
    return this.model.create([data], options).then(([document]) => document);
  }

  findById(id, options = {}) {
    return this.#applyOptions(this.model.findById(id), options).exec();
  }

  findOne(filter = {}, options = {}) {
    return this.#applyOptions(this.model.findOne(filter), options).exec();
  }

  findOneAndUpdate(filter, update, options = {}) {
    return this.model.findOneAndUpdate(filter, update, {
      new: true,
      runValidators: true,
      ...options,
    }).exec();
  }

  findMany(filter = {}, options = {}) {
    return this.#applyOptions(this.model.find(filter), options).exec();
  }

  updateById(id, update, options = {}) {
    return this.model.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
      ...options,
    }).exec();
  }

  deleteById(id) {
    return this.model.findByIdAndDelete(id).exec();
  }

  findOneAndDelete(filter, options = {}) {
    return this.model.findOneAndDelete(filter, options).exec();
  }

  deleteMany(filter = {}) {
    return this.model.deleteMany(filter).exec();
  }

  count(filter = {}) {
    return this.model.countDocuments(filter).exec();
  }

  #applyOptions(query, options) {
    if (options.select) query.select(options.select);
    if (options.populate) {
      for (const populate of Array.isArray(options.populate) ? options.populate : [options.populate]) {
        query.populate(populate);
      }
    }
    if (options.sort) query.sort(options.sort);
    if (Number.isInteger(options.skip) && options.skip > 0) query.skip(options.skip);
    if (Number.isInteger(options.limit) && options.limit > 0) query.limit(options.limit);
    if (options.lean) query.lean();
    return query;
  }
}
