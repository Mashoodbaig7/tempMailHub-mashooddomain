import AuthModel from '../../../models/AuthModel.js';
import UserSubscription from '../../../models/UserSubscriptionModel.js';
import { INTERNAL_SERVER_ERROR_MESSAGE, USER_DELETED_SUCCESSFULLY } from '../../../constants/index.js';

const deleteUserController = async (req, res) => {
    try {
        const { id } = req.params;

        // Delete user from Auth Model
        const deletedUser = await AuthModel.findByIdAndDelete(id);

        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Delete user subscription
        await UserSubscription.findOneAndDelete({ userId: id });

        res.status(200).json({
            success: true,
            message: USER_DELETED_SUCCESSFULLY,
            data: {
                id: deletedUser._id,
                name: deletedUser.name,
                email: deletedUser.email
            }
        });

    } catch (error) {
        console.error("Delete User Error:", error);
        res.status(500).json({
            success: false,
            message: INTERNAL_SERVER_ERROR_MESSAGE,
            error: error.message
        });
    }
}

export default deleteUserController;
