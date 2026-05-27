sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox"
], (Controller, JSONModel, MessageBox) => {
    "use strict";
    var btnCode, btnText;
    let Gateentryno;
    let Vehicleno;
    let Vbeln;

    return Controller.extend("zsdautobatchdetermination.controller.View1", {
        onInit() {
            let that = this;
            let oFormModel = new JSONModel();
            this.getView().setModel(oFormModel, "FormModel");
            var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/Z_BATCH_DETERMINATION_SRV/");
            this.getView().setModel(oModel);
            var viewModel = new sap.ui.model.json.JSONModel({
                StartLoading: false
            });
            that.getView().setModel(viewModel, "viewModel");
            
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);

            oRouter.getRoute("RouteView1").attachMatched(this._onRouteMatched, this);

        },
       
        _onGateInPress: function () {
            btnCode = "Change"
            btnText = "GateChange";
            var ODialogOpen = this.getView().byId("idDialog");
            ODialogOpen.open();
            this.onRouteMatched();
        },
        onRouteMatched: function(){
            var oModel = this.getView().getModel("FormModel");
            oModel.setData( { results: []});
            oModel.refresh(true);
 
        },

        _onCancel: function () {
            var ODialogClose = this.getView().byId("idDialog");
            ODialogClose.close();
        },

        GateEntryNoValueHelp: function () {
            let that = this;
            if (!this.GateEntry) {
                this.GateEntry = sap.ui.xmlfragment("zsdautobatchdetermination.view.GateEntryNumber", this);
                this.getView().addDependent(this.GateEntry);
            }
            this.GateEntry.open();
            this.GateEntry.setBusy(true);
            this.getView().getModel().read("/ZGATENO_VALIDSet", {
                success: function (oData) {
                    let uniq = {}, arr = [];
                    for (let i = 0; i < oData.results.length; i++) {
                        let item = oData.results[i];
                        if (!uniq[item.Gateentryno]) {
                            uniq[item.Gateentryno] = true;
                            arr.push({
                                Gateentryno: item.Gateentryno,
                                Vehicleno: item.Vehicleno,
                                Vbeln: item.Vbeln
                            });
                        }
                    }
                    let omodel = new sap.ui.model.json.JSONModel({ results: arr });
                    that.getView().setModel(omodel, "GateModel");
                    that.GateEntry.setBusy(false);
                },
                error: function () {
                    sap.m.MessageBox.show("Error loading Gate Data");
                    that.GateEntry.setBusy(false);
                }
            })
        },
        GateEntryValueHelpConfirm: function (oEvent) {
            let oSelectedItem = oEvent.getParameter("selectedItem");
            if (!oSelectedItem) {
                return;
            }
            // let oSelectedGateEntryNo = oSelectedItem.getTitle();
            //  this.getView().getModel("FormModel").setProperty("/Gateentryno", oSelectedGateEntryNo);
            //  this.getView().getModel("FormModel").setProperty("/Vehicleno", );
            //  this.getView().getModel("FormModel").setProperty("/Vbeln", );

            let oBindingContext = oSelectedItem.getBindingContext("GateModel");
            let oSelectedData = oBindingContext.getObject();

            this.getView().getModel("FormModel").setProperty("/Gateentryno", oSelectedData.Gateentryno);
            //  this.getView().getModel("FormModel").setProperty("/Vehicleno", oSelectedData.Vehicleno);
            //  this.getView().getModel("FormModel").setProperty("/Vbeln", oSelectedData.Vbeln);
        },
        GateEntrySearch: function (oEvent) {
            let sValue = oEvent.getParameter("value");
            let aFilters = new sap.ui.model.Filter("Gateentryno", FilterOperator.EQ, sValue);
            oEvent.getSource().getBinding("items").filter([aFilters]);
        },

        DeliveryNoValueHelp: function () {
            let that = this;
            let sFilters = [];
            if (!this.Delivery) {
                this.Delivery = sap.ui.xmlfragment("zsdautobatchdetermination.view.Delivery", this);
                this.getView().addDependent(this.Delivery);
            }
            this.Delivery.open();
            this.Delivery.setBusy(true);
            let GateEntryNumber = this.getView().byId("idInpGateEntryNo").getValue();
            if (GateEntryNumber) {
                sFilters.push(new sap.ui.model.Filter("Gateentryno", sap.ui.model.FilterOperator.EQ, GateEntryNumber));
            }
            this.getView().getModel().read("/ZGATENO_VALIDSet", {
                filters: sFilters,
                success: function (oData) {
                    let uniq = {}, arry = [];

                    oData.results.forEach(item => {
                        if (!uniq[item.Vbeln]) {
                            uniq[item.Vbeln] = true;
                            arry.push({ Vbeln: item.Vbeln });
                        }
                    });
                    let oModel = new sap.ui.model.json.JSONModel({ results: arry });
                    that.getView().setModel(oModel, "DeliveryModel");

                    that.Delivery.setBusy(false);
                },
                error: function () {
                    that.Delivery.setBusy(false);
                    sap.m.MessageBox.error("Delivery data could not be loaded.");
                }
            });
        },


        DeliveryValueHelpConfirm: function (oEvent) {
            let oSelectedItem = oEvent.getParameter("selectedItem");
            if (!oSelectedItem) {
                return;
            }
            let Delevery = oSelectedItem.getTitle();
            this.getView().getModel("FormModel").setProperty("/Vbeln", Delevery);
        },
        DeliverySearchHelp: function (oEvent) {
            let sValue = oEvent.getParameter("value");
            let aFilter = new sap.ui.model.Filter("Vbeln", sap.ui.model.FilterOperator.EQ, sValue);
            oEvent.getSource().getBinding("items").filter([aFilter]);
        },

        onVehiclenoChange: function (oEvent) {
            let vehicleno = oEvent.getSource().getValue().trim();
            let showButton = vehicleno !== "";
            this.getView().getModel("viewModel").setProperty("/StartLoading", showButton);
        },


        _onSubmit: function () {
            let that = this;
            let aFilters = [];
            let GateEntryInput = this.getView().byId("idInpGateEntryNo").getValue();
            if (GateEntryInput) {
                aFilters.push(new sap.ui.model.Filter("Gateentryno", sap.ui.model.FilterOperator.EQ, GateEntryInput));
            }
            this.getView().setBusy(true);
            this.getView().getModel().read("/ZGATENO_VALIDSet", {
                filters: aFilters,
                success: function (oData) {
                    that.getView().setBusy(false);
                    if (oData.results.length > 0) {
                        let oResults = oData.results[0];
                        that.getView().getModel("FormModel").setProperty("/Gateentryno", oResults.Gateentryno);
                        that.getView().getModel("FormModel").setProperty("/Vehicleno", oResults.Vehicleno);
                        that.getView().getModel("FormModel").setProperty("/Vbeln", oResults.Vbeln);


                        let StartLoading = oResults.Vehicleno && oResults.Vehicleno.trim() !== "";
                        that.getView().getModel("viewModel").setProperty("/StartLoading", StartLoading);

                        if (StartLoading) {
                            MessageBox.success("Verification successful.");
                        } else {
                            MessageBox.warning("Gate entry number is incorrect.");
                        }
                    } else {
                        MessageBox.error("Data not set. Gate entry number may be wrong.");
                        that.getView().getModel("viewModel").setProperty("/StartLoading", false);
                    }

                },
                error: function () {
                    that.getView().setBusy(false);
                    sap.m.MessageBox.show("Api NOT Load");
                }
            })
        },



        onStartLoading: function () {
            let oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            let Gateentryno = this.getView().byId("idInpGateEntryNo").getValue();
            let Delivery = this.getView().byId("idLabDeliveryNumber").getValue();
            let Vehicleno = this.getView().byId("idLabVehicleNumber").getValue();
            oRouter.navTo("RouteSub", {
                Gateentryno: encodeURIComponent(Gateentryno),
                Delivery: encodeURIComponent(Delivery),
                Vehicleno: encodeURIComponent(Vehicleno),

            });
        },


        _onDraft: function(){
            let that = this;
            
        }
    });
});