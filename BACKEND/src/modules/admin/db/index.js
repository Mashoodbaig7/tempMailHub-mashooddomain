import PackagesModel from "../../../models/PackagesModel.js";

const getAll = async () => await PackagesModel.find();

const addData = (data) =>
    PackagesModel(data).save().then((user) => user.toObject());

const deleteById = async (id) => await PackagesModel.findByIdAndDelete(id);

const updateById = async (id, data) => await PackagesModel.findByIdAndUpdate(id, data);
const findByEmail = async (email) => await PackagesModel.findOne({ email });


export {
    getAll,
    addData,
    deleteById,
    updateById,
    findByEmail
}